export type ChatAnswer = {
  content: string;
  finishReason: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

/** The parts of the reply we read. Everything optional: it came off the wire. */
type RawReply = {
  choices?: Array<{
    message?: { content?: unknown };
    finish_reason?: unknown;
  }>;
  usage?: {
    prompt_tokens?: unknown;
    completion_tokens?: unknown;
    total_tokens?: unknown;
  };
};

function toCount(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

/**
 * Token counts, or zeros. Works on any reply, including one that only
 * asks for a tool and so has no content to read.
 */
export function readUsage(data: unknown): ChatAnswer["usage"] {
  const body = typeof data === "object" && data !== null ? (data as RawReply) : {};

  return {
    promptTokens: toCount(body.usage?.prompt_tokens),
    completionTokens: toCount(body.usage?.completion_tokens),
    totalTokens: toCount(body.usage?.total_tokens),
  };
}

/**
 * Pulls the answer out of a /chat/completions reply.
 * Checks every hop, because a missing field here turns into
 * "cannot read properties of undefined" far away from the cause.
 */
export function readAnswer(data: unknown): ChatAnswer {
  if (typeof data !== "object" || data === null) {
    throw new Error(`Reply was not an object: ${JSON.stringify(data)}`);
  }

  const body = data as RawReply;
  const choices = body.choices;

  // choices can be an empty array: the last streaming chunk carries usage only.
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error("Reply had no choices. Nothing to read.");
  }

  const first = choices[0];
  const content = first?.message?.content;

  if (typeof content !== "string") {
    throw new Error(`Reply had no message content: ${JSON.stringify(first).slice(0, 200)}`);
  }

  const finishReason = typeof first.finish_reason === "string" ? first.finish_reason : "unknown";

  return { content, finishReason, usage: readUsage(data) };
}
