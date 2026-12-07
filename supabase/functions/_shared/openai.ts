export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function callChatModel(
  messages: ChatMessage[],
  options?: { maxTokens?: number; temperature?: number },
): Promise<string> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    throw new LlmUnavailableError(
      "AI is not configured yet. Set OPENAI_API_KEY on the Edge Function secrets.",
    );
  }

  const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 500,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("OpenAI error", res.status, detail);
    throw new LlmUnavailableError(
      "The AI provider returned an error. Please try again later.",
    );
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new LlmUnavailableError("Empty AI response.");
  }
  return content.trim().slice(0, 4000);
}

export class LlmUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmUnavailableError";
  }
}
