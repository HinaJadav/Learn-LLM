import { buildMockReply } from "./reply.js";

/** True when the request asked for a streamed reply. */
export function wantsStream(rawBody: string): boolean {
  try {
    const parsed = JSON.parse(rawBody) as { stream?: unknown };
    return parsed.stream === true;
  } catch {
    return false;
  }
}

function sse(payload: unknown): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

/**
 * The same reply, cut into Server-Sent Events the way a real provider sends it:
 * a role chunk, one chunk per word, a finish chunk, a usage-only chunk whose
 * `choices` is empty, and finally [DONE].
 */
export function buildMockChunks(rawBody: string): string[] {
  const reply = buildMockReply(rawBody);
  const content = reply.choices[0].message.content;

  const base = {
    id: reply.id,
    object: "chat.completion.chunk",
    created: reply.created,
    model: reply.model,
  };

  const chunks: string[] = [
    sse({
      ...base,
      choices: [{ index: 0, delta: { role: "assistant" }, finish_reason: null }],
    }),
  ];

  const words = content.split(" ");

  words.forEach((word, index) => {
    const piece = index === 0 ? word : ` ${word}`;
    chunks.push(
      sse({
        ...base,
        choices: [{ index: 0, delta: { content: piece }, finish_reason: null }],
      }),
    );
  });

  chunks.push(sse({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }));

  // Usage arrives with no choices at all. Clients that read choices[0] crash here.
  chunks.push(sse({ ...base, choices: [], usage: reply.usage }));
  chunks.push("data: [DONE]\n\n");

  return chunks;
}
