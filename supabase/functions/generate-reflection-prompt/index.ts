import { AuthError, requireUser } from "../_shared/auth.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";
import { callChatModel, LlmUnavailableError } from "../_shared/openai.ts";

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
    const theme =
      typeof body?.theme === "string" && body.theme.trim()
        ? body.theme.trim().slice(0, 80)
        : "gentle end-of-day reflection";

    // Do NOT load journal or mood content into the prompt.
    try {
      const prompt = await callChatModel(
        [
          {
            role: "system",
            content:
              "You write one short, warm reflection prompt for a student journal. " +
              "No diagnosis, no therapy language, no rewards. Return plain text only, one or two sentences.",
          },
          {
            role: "user",
            content: `Theme: ${theme}`,
          },
        ],
        { maxTokens: 120, temperature: 0.8 },
      );

      return jsonResponse({
        draft: {
          type: "reflection_prompt",
          prompt,
          theme,
        },
        requires_approval: true,
      });
    } catch (err) {
      if (err instanceof LlmUnavailableError) {
        return jsonResponse({
          draft: {
            type: "reflection_prompt",
            prompt:
              "What is one small thing that felt manageable today, and what might help tomorrow feel a little lighter?",
            theme,
            fallback: true,
          },
          requires_approval: true,
          warning: err.message,
        });
      }
      throw err;
    }
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, 401);
    }
    console.error(err);
    return errorResponse("Unexpected server error", 500);
  }
});
