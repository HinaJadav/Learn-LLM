import { describe, expect, it } from "vitest";
import { createLlm, type LlmConfig } from "./index.js";

const config: LlmConfig = {
  baseUrl: "http://localhost:9999/v1",
  apiKey: "test-key",
  model: "mock-model",
};

function jsonFetch(body: unknown): typeof fetch {
  return async () =>
    new Response(JSON.stringify(body), {
      status: 200,
      statusText: "OK",
    });
}

const plainReply = {
  choices: [{ message: { role: "assistant", content: "hello" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 9, completion_tokens: 5, total_tokens: 14 },
};

const toolReply = {
  choices: [
    {
      message: {
        content: null,
        tool_calls: [
          {
            id: "call_1",
            type: "function",
            function: {
              name: "getClinicInfo",
              arguments: '{"field":"timings"}',
            },
          },
        ],
      },
      finish_reason: "tool_calls",
    },
  ],
  usage: { prompt_tokens: 30, completion_tokens: 12, total_tokens: 42 },
};

describe("createLlm().chat", () => {
  it("returns the answer and no tool calls", async () => {
    const llm = createLlm(config, jsonFetch(plainReply));
    const result = await llm.chat([{ role: "user", content: "hi" }]);

    expect(result.content).toBe("hello");
    expect(result.finishReason).toBe("stop");
    expect(result.usage.totalTokens).toBe(14);
    expect(result.toolCalls).toEqual([]);
  });

  it("returns tool calls instead of throwing on content: null", async () => {
    const llm = createLlm(config, jsonFetch(toolReply));
    const result = await llm.chat([{ role: "user", content: "timings?" }]);

    expect(result.finishReason).toBe("tool_calls");
    expect(result.content).toBe("");
    expect(result.toolCalls[0].name).toBe("getClinicInfo");
    expect(result.usage.totalTokens).toBe(42);
  });
});

describe("createLlm().stream", () => {
  it("calls onPiece for each fragment and returns the whole answer", async () => {
    const events = [
      'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"lo"}},{"x":1}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n',
      'data: {"choices":[],"usage":{"total_tokens":7}}\n\n',
      "data: [DONE]\n\n",
    ].join("");

    const llm = createLlm(config, async () => new Response(events, { status: 200 }));

    const pieces: string[] = [];
    const result = await llm.stream([{ role: "user", content: "hi" }], (text) => pieces.push(text));

    expect(pieces).toEqual(["Hel", "lo"]);
    expect(result.content).toBe("Hello");
    expect(result.finishReason).toBe("stop");
    expect(result.usage.totalTokens).toBe(7);
  });
});

describe("createLlm().explainError", () => {
  it("turns a refused connection into advice", () => {
    const llm = createLlm(config, jsonFetch(plainReply));
    const error = new Error("fetch failed", { cause: { code: "ECONNREFUSED" } });

    expect(llm.explainError(error)).toMatch(/nothing is listening/);
  });
});
