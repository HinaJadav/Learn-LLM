import { readConfig, type LlmConfig } from "../level1/config.js";
import { sendChat, type ChatMessage } from "../level1/client.js";
import { readAnswer, readUsage, type ChatAnswer } from "../level1/reply.js";
import { describeError } from "../level1/errors.js";
import { streamChat } from "../level3/stream.js";
import { readToolCalls, type ToolCall } from "../level4/toolCalls.js";

export type { ChatMessage, ChatAnswer, LlmConfig, ToolCall };

export type ChatOptions = { tools?: unknown[] };

/** An answer, or a request to run tools. Never both. */
export type ChatResult = ChatAnswer & { toolCalls: ToolCall[] };

export type Llm = {
  config: LlmConfig;
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<ChatResult>;
  stream(
    messages: ChatMessage[],
    onPiece: (text: string) => void,
    options?: ChatOptions,
  ): Promise<ChatAnswer>;
  explainError(error: unknown): string;
};

/**
 * The single thing another project imports. Everything provider-specific
 * lives in .env, so switching provider never changes code that uses this.
 */
export function createLlm(config: LlmConfig = readConfig(), fetchFn: typeof fetch = fetch): Llm {
  return {
    config,

    async chat(messages, options = {}) {
      const data = await sendChat(config, messages, fetchFn, options);
      const toolCalls = readToolCalls(data);

      // A tool request has content: null, so readAnswer would throw here.
      if (toolCalls.length > 0) {
        return {
          content: "",
          finishReason: "tool_calls",
          usage: readUsage(data),
          toolCalls,
        };
      }

      return { ...readAnswer(data), toolCalls: [] };
    },

    async stream(messages, onPiece, options = {}) {
      return streamChat(config, messages, onPiece, fetchFn, options);
    },

    explainError(error) {
      return describeError(error, config.baseUrl);
    },
  };
}
