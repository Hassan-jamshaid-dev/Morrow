import { AuthError, requireUser } from "../_shared/auth.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { callChatModel, LlmUnavailableError } from "../_shared/openai.ts";
import {
  assessSafety,
  DISTRESS_REPLY,
  HARMFUL_REFUSAL,
  OWL_SYSTEM_PROMPT,
} from "../_shared/safety.ts";

const MAX_MESSAGE_LENGTH = 2000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 12;
const HISTORY_LIMIT = 12;
const MEMORY_LIMIT = 8;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const { user, service } = await requireUser(req);
    const body = await req.json();
    const content = typeof body?.message === "string" ? body.message.trim() : "";
    let conversationId =
      typeof body?.conversation_id === "string" ? body.conversation_id : null;

    if (!content) {
      return errorResponse("Message is required");
    }
    if (content.length > MAX_MESSAGE_LENGTH) {
      return errorResponse(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer`);
    }

    // Rate limit
    const now = new Date();
    const { data: rateRow } = await service
      .from("companion_chat_rate_limits")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (rateRow) {
      const windowStart = new Date(rateRow.window_started_at).getTime();
      if (now.getTime() - windowStart < RATE_LIMIT_WINDOW_MS) {
        if (rateRow.request_count >= RATE_LIMIT_MAX) {
          return errorResponse("Too many messages — wait a minute and try again.", 429);
        }
        await service
          .from("companion_chat_rate_limits")
          .update({ request_count: rateRow.request_count + 1 })
          .eq("user_id", user.id);
      } else {
        await service.from("companion_chat_rate_limits").upsert({
          user_id: user.id,
          window_started_at: now.toISOString(),
          request_count: 1,
        });
      }
    } else {
      await service.from("companion_chat_rate_limits").insert({
        user_id: user.id,
        window_started_at: now.toISOString(),
        request_count: 1,
      });
    }

    if (conversationId) {
      const { data: conv, error: convErr } = await service
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (convErr || !conv) {
        return errorResponse("Conversation not found", 404);
      }
    } else {
      const title = content.slice(0, 48) || "Chat with owl";
      const { data: created, error: createErr } = await service
        .from("conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      if (createErr || !created) {
        console.error(createErr);
        return errorResponse("Could not start conversation", 500);
      }
      conversationId = created.id;
    }

    const safety = assessSafety(content);

    const { data: userMsg, error: userMsgErr } = await service
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: user.id,
        role: "user",
        content,
        safety_flagged: safety.distress || safety.refuseHarmful,
      })
      .select("*")
      .single();
    if (userMsgErr || !userMsg) {
      console.error(userMsgErr);
      return errorResponse("Could not save message", 500);
    }

    let assistantText: string;
    let usedModel = false;

    if (safety.distress) {
      assistantText = DISTRESS_REPLY;
    } else if (safety.refuseHarmful) {
      assistantText = HARMFUL_REFUSAL;
    } else {
      const [{ data: memories }, { data: history }] = await Promise.all([
        service
          .from("companion_memories")
          .select("content")
          .eq("user_id", user.id)
          .eq("user_approved", true)
          .order("created_at", { ascending: false })
          .limit(MEMORY_LIMIT),
        service
          .from("messages")
          .select("role, content")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: false })
          .limit(HISTORY_LIMIT),
      ]);

      // Never include journal or wellbeing content.
      const memoryBlock =
        (memories ?? [])
          .map((m: { content: string }) => `- ${m.content}`)
          .join("\n") || "- (none yet)";

      const historyChrono = [...(history ?? [])].reverse();
      const chatMessages = [
        {
          role: "system" as const,
          content: `${OWL_SYSTEM_PROMPT}\n\nApproved student memories (user-approved only):\n${memoryBlock}`,
        },
        ...historyChrono.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ];

      try {
        assistantText = await callChatModel(chatMessages, { maxTokens: 450 });
        usedModel = true;
      } catch (err) {
        if (err instanceof LlmUnavailableError) {
          return errorResponse(err.message, 503);
        }
        throw err;
      }
    }

    // Soft validation: strip accidental XP/coin claims
    assistantText = assistantText
      .replace(/\b(awarded|granted|gave you)\s+\d+\s*(xp|coins?)\b/gi, "")
      .trim()
      .slice(0, 4000);

    if (!assistantText) {
      assistantText =
        "I'm here with you. Want to talk about your next study step, or take a short break together?";
    }

    const { data: assistantMsg, error: asstErr } = await service
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: user.id,
        role: "assistant",
        content: assistantText,
        safety_flagged: safety.distress || safety.refuseHarmful,
      })
      .select("*")
      .single();
    if (asstErr || !assistantMsg) {
      console.error(asstErr);
      return errorResponse("Could not save reply", 500);
    }

    await service
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);

    // Propose unapproved memory only when the student asks the owl to remember
    let proposedMemory: { id: string; content: string } | null = null;
    const wantsRemember =
      usedModel &&
      !safety.distress &&
      /\b(remember (that|this|i)|please remember)\b/i.test(content);
    if (wantsRemember) {
      const snippet = content.replace(/\bplease remember\b/i, "").trim().slice(0, 180);
      if (snippet.length > 8) {
        const { data: mem } = await service
          .from("companion_memories")
          .insert({
            user_id: user.id,
            content: snippet,
            user_approved: false,
            source_message_id: userMsg.id,
          })
          .select("id, content")
          .single();
        if (mem) {
          proposedMemory = mem;
        }
      }
    }

    return jsonResponse({
      conversation_id: conversationId,
      user_message: userMsg,
      assistant_message: assistantMsg,
      proposed_memory: proposedMemory,
      safety: {
        distress: safety.distress,
        refuse_harmful: safety.refuseHarmful,
      },
      // Explicit: no rewards from chat
      xp_awarded: 0,
      coins_awarded: 0,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, 401);
    }
    console.error(err);
    return errorResponse("Unexpected server error", 500);
  }
});
