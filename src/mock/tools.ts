type Message = { role?: unknown; content?: unknown };

type RawRequest = {
  model?: unknown;
  tools?: unknown;
  messages?: Message[];
};

/** Words that make the mock reach for the clinic-info tool. */
const TRIGGERS: Record<string, string> = {
  timing: "timings",
  timings: "timings",
  hours: "timings",
  open: "timings",
  address: "address",
  where: "address",
  location: "address",
  phone: "phone",
  contact: "phone",
};

/** Which field the question is about, or null if none of them. */
export function pickField(text: string): string | null {
  for (const word of text.toLowerCase().split(/[^a-z]+/)) {
    if (word !== "" && TRIGGERS[word] !== undefined) {
      return TRIGGERS[word];
    }
  }
  return null;
}

function reply(model: string, message: object, finishReason: string) {
  return {
    id: "chatcmpl-mock-tool",
    object: "chat.completion",
    created: 1733500000,
    model,
    choices: [{ index: 0, message, finish_reason: finishReason }],
    usage: { prompt_tokens: 30, completion_tokens: 12, total_tokens: 42 },
  };
}

/**
 * Returns a tool-call reply, a final answer after a tool result,
 * or null to let the plain echo handle it.
 */
export function buildToolReply(rawBody: string): object | null {
  let request: RawRequest;

  try {
    request = JSON.parse(rawBody) as RawRequest;
  } catch {
    return null;
  }

  const messages = Array.isArray(request.messages) ? request.messages : [];
  const model = typeof request.model === "string" ? request.model : "mock-model";

  // Round 2: your code ran the tool and sent the result back.
  const toolResult = messages.filter((message) => message.role === "tool").at(-1);

  if (toolResult !== undefined) {
    return reply(
      model,
      {
        role: "assistant",
        content: `Here you go: ${String(toolResult.content)}`,
      },
      "stop",
    );
  }

  if (!Array.isArray(request.tools) || request.tools.length === 0) {
    return null;
  }

  const lastUser = messages.filter((message) => message.role === "user").at(-1);
  const field = typeof lastUser?.content === "string" ? pickField(lastUser.content) : null;

  if (field === null) {
    return null;
  }

  // Round 1: ask for the tool. arguments is a STRING, not an object.
  return reply(
    model,
    {
      role: "assistant",
      content: null,
      tool_calls: [
        {
          id: "call_1",
          type: "function",
          function: {
            name: "getClinicInfo",
            arguments: JSON.stringify({ field }),
          },
        },
      ],
    },
    "tool_calls",
  );
}
