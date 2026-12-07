import { describe, expect, it } from "vitest";
import { buildMockReply } from "./reply.js";

function body(messages: Array<{ role: string; content: string }>): string {
  return JSON.stringify({ model: "mock-model", messages });
}

function contentOf(raw: string): string {
  return buildMockReply(raw).choices[0].message.content;
}

describe("buildMockReply", () => {
  it("echoes the only user message", () => {
    const text = contentOf(body([{ role: "user", content: "hi" }]));
    expect(text).toBe('You said: "hi" (I received 1 message(s))');
  });

  it("echoes the last user message and counts the whole history", () => {
    const text = contentOf(
      body([
        { role: "user", content: "my name is Hina" },
        { role: "assistant", content: "noted" },
        { role: "user", content: "what is my name?" },
      ]),
    );
    expect(text).toBe('You said: "what is my name?" (I received 3 message(s))');
  });

  it("ignores system and assistant messages when picking the echo", () => {
    const text = contentOf(
      body([
        { role: "system", content: "be brief" },
        { role: "user", content: "hello" },
        { role: "assistant", content: "hi" },
      ]),
    );
    expect(text).toContain('You said: "hello"');
  });

  it("says so when there is no user message", () => {
    expect(contentOf(body([{ role: "system", content: "be brief" }]))).toMatch(/No user message/);
  });

  it("does not throw on a body that is not JSON", () => {
    expect(contentOf("<html>")).toMatch(/No user message in the 0/);
  });

  it("reports token counts that grow with the request", () => {
    const short = buildMockReply(body([{ role: "user", content: "hi" }]));
    const long = buildMockReply(body([{ role: "user", content: "hi".repeat(100) }]));
    expect(long.usage.prompt_tokens).toBeGreaterThan(short.usage.prompt_tokens);
  });
});
