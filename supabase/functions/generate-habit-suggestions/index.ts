import { AuthError, requireUser } from "../_shared/auth.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { callChatModel, LlmUnavailableError } from "../_shared/openai.ts";

type HabitDraft = {
  type: "habit_suggestions";
  suggestions: Array<{
    title: string;
    frequency: "daily" | "weekdays" | "weekly";
    difficulty: "easy" | "medium" | "hard";
    reason: string;
  }>;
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
    const focus =
      typeof body?.focus === "string" && body.focus.trim()
        ? body.focus.trim().slice(0, 200)
        : "steady study routines";

    const fallback: HabitDraft = {
      type: "habit_suggestions",
      suggestions: [
        {
          title: "10-minute desk reset",
          frequency: "daily",
          difficulty: "easy",
          reason: "A tiny reset lowers friction before studying.",
        },
        {
          title: "One focused reading block",
          frequency: "weekdays",
          difficulty: "medium",
          reason: "Builds consistency without weekend pressure.",
        },
        {
          title: "Weekly plan review",
          frequency: "weekly",
          difficulty: "easy",
          reason: "Keeps next week realistic.",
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
              "Return ONLY valid JSON: { suggestions: [{ title, frequency (daily|weekdays|weekly), difficulty (easy|medium|hard), reason }] }. " +
              "Max 4 gentle habits. No medical advice. Drafts only — student must approve.",
          },
          { role: "user", content: `Focus area: ${focus}` },
        ],
        { maxTokens: 400, temperature: 0.6 },
      );

      const parsed = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ""));
      const suggestions = Array.isArray(parsed.suggestions)
        ? parsed.suggestions.slice(0, 4).map((s: Record<string, unknown>) => ({
            title: String(s.title ?? "New habit").slice(0, 80),
            frequency: (["daily", "weekdays", "weekly"].includes(
              String(s.frequency),
            )
              ? s.frequency
              : "daily") as HabitDraft["suggestions"][0]["frequency"],
            difficulty: (["easy", "medium", "hard"].includes(
              String(s.difficulty),
            )
              ? s.difficulty
              : "easy") as HabitDraft["suggestions"][0]["difficulty"],
            reason: String(s.reason ?? "").slice(0, 200),
          }))
        : fallback.suggestions;

      return jsonResponse({
        draft: { type: "habit_suggestions", suggestions } satisfies HabitDraft,
        requires_approval: true,
      });
    } catch (err) {
      if (err instanceof LlmUnavailableError) {
        return jsonResponse({
          draft: fallback,
          requires_approval: true,
          warning: err.message,
        });
      }
      return jsonResponse({
        draft: fallback,
        requires_approval: true,
        warning: "Could not parse AI suggestions; returning structured stub.",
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
