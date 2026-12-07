import { AuthError, requireUser } from "../_shared/auth.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { callChatModel, LlmUnavailableError } from "../_shared/openai.ts";

type StudyDraft = {
  type: "study_plan";
  title: string;
  summary: string;
  tasks: Array<{ title: string; estimated_minutes: number; notes?: string }>;
  fallback?: boolean;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    await requireUser(req);
    const body = await req.json().catch(() => ({}));
    const goal =
      typeof body?.goal === "string" && body.goal.trim()
        ? body.goal.trim().slice(0, 300)
        : "Prepare for upcoming classes";
    const days = Math.min(Math.max(Number(body?.days) || 3, 1), 14);

    const fallback: StudyDraft = {
      type: "study_plan",
      title: `${days}-day focus plan`,
      summary: `A lightweight draft plan for: ${goal}. Review and approve before creating tasks.`,
      tasks: [
        {
          title: "List top 3 priorities",
          estimated_minutes: 20,
          notes: "Keep it honest and short.",
        },
        {
          title: "Deep-focus block",
          estimated_minutes: 45,
          notes: "One subject only.",
        },
        {
          title: "Quick review + next step",
          estimated_minutes: 15,
        },
      ],
      fallback: true,
    };

    try {
      const raw = await callChatModel(
        [
          {
            role: "system",
            content:
              "Return ONLY valid JSON with keys: title (string), summary (string), " +
              "tasks (array of {title, estimated_minutes, notes?}). Max 6 tasks. " +
              "No XP, no medical advice. Student must approve before anything is created.",
          },
          {
            role: "user",
            content: `Goal: ${goal}\nDays available: ${days}`,
          },
        ],
        { maxTokens: 500, temperature: 0.5 },
      );

      const parsed = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ""));
      const draft: StudyDraft = {
        type: "study_plan",
        title: String(parsed.title ?? fallback.title).slice(0, 120),
        summary: String(parsed.summary ?? fallback.summary).slice(0, 500),
        tasks: Array.isArray(parsed.tasks)
          ? parsed.tasks.slice(0, 6).map((t: Record<string, unknown>) => ({
              title: String(t.title ?? "Study block").slice(0, 120),
              estimated_minutes: Math.min(
                Math.max(Number(t.estimated_minutes) || 25, 5),
                180,
              ),
              notes: t.notes ? String(t.notes).slice(0, 200) : undefined,
            }))
          : fallback.tasks,
      };

      return jsonResponse({
        draft,
        requires_approval: true,
        note: "Draft only — create tasks manually after student approval.",
      });
    } catch (err) {
      if (err instanceof LlmUnavailableError) {
        return jsonResponse({
          draft: fallback,
          requires_approval: true,
          warning: err.message,
        });
      }
      // JSON parse failures → fallback structure
      return jsonResponse({
        draft: fallback,
        requires_approval: true,
        warning: "Could not parse AI plan; returning structured stub.",
      });
    }
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, 401);
    }
    console.error(err);
    return errorResponse("Unexpected server error", 500);
  }
});
