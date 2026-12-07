import { describe, expect, it } from "vitest";
import { readAnswer } from "./reply.js";

const good = {
  choices: [
    {
      index: 0,
      message: { role: "assistant", content: "Hello from the mock server" },
      finish_reason: "stop",
    },
  ],
  usage: { prompt_tokens: 9, completion_tokens: 5, total_tokens: 14 },
};

describe("readAnswer", () => {
  it("reads content, finish reason and usage", () => {
    expect(readAnswer(good)).toEqual({
      content: "Hello from the mock server",
      finishReason: "stop",
      usage: { promptTokens: 9, completionTokens: 5, totalTokens: 14 },
    });
  });

  it("throws when choices is empty (usage-only chunk)", () => {
    expect(() => readAnswer({ choices: [], usage: good.usage })).toThrow(/no choices/);
  });

  it("throws when choices is missing", () => {
    expect(() => readAnswer({ error: { message: "bad key" } })).toThrow(/no choices/);
  });

  it("throws when content is missing", () => {
    expect(() => readAnswer({ choices: [{ message: {} }] })).toThrow(/no message content/);
  });

  it("counts usage as zero when the provider omits it", () => {
    const answer = readAnswer({ choices: good.choices });
    expect(answer.usage).toEqual({
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    });
  });

  it("keeps a non-stop finish reason", () => {
    const cut = { choices: [{ ...good.choices[0], finish_reason: "length" }] };
    expect(readAnswer(cut).finishReason).toBe("length");
  });
});
