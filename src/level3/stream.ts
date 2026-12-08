import type { LlmConfig } from "../level1/config.js";
import { buildRequest, type ChatMessage } from "../level1/client.js";
import { readLine, splitLines } from "./sse.js";

export type StreamResult = {
  content: string;
  finishReason: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

/**
 * Sends the request with stream: true and reads the reply as it arrives.
 * `onPiece` is called with every fragment, before the answer is complete.
 */
export async function streamChat(
  config: LlmConfig,
  messages: ChatMessage[],
  onPiece: (text: string) => void,
  fetchFn: typeof fetch = fetch,
  options: { tools?: unknown[] } = {},
): Promise<StreamResult> {
  const { url, init } = buildRequest(config, messages, {
    ...options,
    stream: true,
  });
  const response = await fetchFn(url, init);

  if (!response.ok) {
    throw new Error(
      `LLM call failed: ${response.status} ${response.statusText}\n${await response.text()}`,
    );
  }
  if (!response.body) {
    throw new Error("The reply had no body to stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let content = "";
  let finishReason = "unknown";
  let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    // Bytes in, text out. stream: true keeps half a character for next time.
    buffer += decoder.decode(value, { stream: true });

    const split = splitLines(buffer);
    buffer = split.rest;

    for (const line of split.lines) {
      const piece = readLine(line);

      if (piece === null || piece.done) {
        continue;
      }
      if (piece.text !== "") {
        content += piece.text;
        onPiece(piece.text);
      }
      if (piece.finishReason !== undefined) {
        finishReason = piece.finishReason;
      }
      if (piece.usage !== undefined) {
        usage = piece.usage;
      }
    }
  }

  return { content, finishReason, usage };
}
