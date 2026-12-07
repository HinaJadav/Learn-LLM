export type ToolCall = {
  id: string;
  name: string;
  /** Still a string. Parse it inside the tool, inside a try. */
  rawArguments: string;
};

type RawReply = {
  choices?: Array<{
    message?: {
      tool_calls?: Array<{
        id?: unknown;
        function?: { name?: unknown; arguments?: unknown };
      }>;
    };
    finish_reason?: unknown;
  }>;
};

/**
 * Pulls out the tool calls the model asked for.
 * Returns an empty array when it answered normally.
 */
export function readToolCalls(data: unknown): ToolCall[] {
  if (typeof data !== "object" || data === null) {
    return [];
  }

  const choice = (data as RawReply).choices?.[0];
  const calls = choice?.message?.tool_calls;

  if (!Array.isArray(calls)) {
    return [];
  }

  return calls
    .filter(
      (call) =>
        typeof call.id === "string" &&
        typeof call.function?.name === "string" &&
        typeof call.function?.arguments === "string",
    )
    .map((call) => ({
      id: call.id as string,
      name: call.function?.name as string,
      rawArguments: call.function?.arguments as string,
    }));
}
