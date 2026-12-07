export type StreamPiece = {
  text: string;
  finishReason?: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  done: boolean;
};

/**
 * Splits whatever has arrived into whole lines plus the leftover.
 * The network can cut a line in half, so the leftover must be kept
 * and glued to the next bytes instead of being parsed.
 */
export function splitLines(buffer: string): { lines: string[]; rest: string } {
  const parts = buffer.split("\n");
  const rest = parts.pop() ?? "";
  return { lines: parts, rest };
}

type RawChunk = {
  choices?: Array<{ delta?: { content?: unknown }; finish_reason?: unknown }>;
  usage?: {
    prompt_tokens?: unknown;
    completion_tokens?: unknown;
    total_tokens?: unknown;
  };
};

function toCount(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

/** Reads one SSE line. Returns null for anything that carries no payload. */
export function readLine(line: string): StreamPiece | null {
  const trimmed = line.trim();

  if (trimmed === "" || !trimmed.startsWith("data:")) {
    return null;
  }

  const payload = trimmed.slice("data:".length).trim();

  // Not JSON: the end-of-stream marker.
  if (payload === "[DONE]") {
    return { text: "", done: true };
  }

  let chunk: RawChunk;

  try {
    chunk = JSON.parse(payload) as RawChunk;
  } catch {
    return null;
  }

  // choices can be empty: the usage-only chunk.
  const choice = Array.isArray(chunk.choices) ? chunk.choices[0] : undefined;
  const content = choice?.delta?.content;

  return {
    text: typeof content === "string" ? content : "",
    finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : undefined,
    usage: chunk.usage
      ? {
          promptTokens: toCount(chunk.usage.prompt_tokens),
          completionTokens: toCount(chunk.usage.completion_tokens),
          totalTokens: toCount(chunk.usage.total_tokens),
        }
      : undefined,
    done: false,
  };
}
