type RawRequest = {
  model?: unknown;
  messages?: Array<{ role?: unknown; content?: unknown }>;
};

/** Rough stand-in for a tokenizer: about 4 characters per token. */
function countTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Builds the mock's reply from the request body.
 * It echoes the last user message and says how many messages it got,
 * so a chat loop can prove it is really sending the whole history.
 */
export function buildMockReply(rawBody: string) {
  let request: RawRequest = {};

  try {
    request = JSON.parse(rawBody) as RawRequest;
  } catch {
    // Keep serving: a bad body becomes an empty request.
  }

  const messages = Array.isArray(request.messages) ? request.messages : [];
  const userMessages = messages.filter((message) => message.role === "user");
  const last = userMessages[userMessages.length - 1];
  const lastText = typeof last?.content === "string" ? last.content : "";

  const content =
    lastText === ""
      ? `No user message in the ${messages.length} message(s) I received.`
      : `You said: "${lastText}" (I received ${messages.length} message(s))`;

  const promptTokens = countTokens(rawBody);

  return {
    id: "chatcmpl-mock-1",
    object: "chat.completion",
    created: 1733500000,
    model: typeof request.model === "string" ? request.model : "mock-model",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: "stop",
      },
    ],
    usage: {
      prompt_tokens: promptTokens,
      completion_tokens: countTokens(content),
      total_tokens: promptTokens + countTokens(content),
    },
  };
}
