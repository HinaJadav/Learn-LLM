import { describe, expect, it } from "vitest";
import { buildMockChunks, wantsStream } from "./stream.js";

const body = JSON.stringify({
  model: "mock-model",
  stream: true,
  messages: [{ role: "user", content: "hi" }],
});

function payloads(raw: string): Array<Record<string, unknown>> {
  return buildMockChunks(raw)
    .filter((chunk) => !chunk.includes("[DONE]"))
    .map((chunk) => JSON.parse(chunk.replace("data: ", "").trim()) as Record<string, unknown>);
}

describe("wantsStream", () => {
  it("is true only when stream is true", () => {
    expect(wantsStream(body)).toBe(true);
    expect(wantsStream(JSON.stringify({ stream: false }))).toBe(false);
    expect(wantsStream(JSON.stringify({}))).toBe(false);
    expect(wantsStream("<html>")).toBe(false);
  });
});

describe("buildMockChunks", () => {
  it("starts with a role chunk and ends with [DONE]", () => {
    const chunks = buildMockChunks(body);
    expect(chunks[0]).toContain('"role":"assistant"');
    expect(chunks[chunks.length - 1]).toBe("data: [DONE]\n\n");
  });

  it("every chunk is one SSE event ending in a blank line", () => {
    for (const chunk of buildMockChunks(body)) {
      expect(chunk.startsWith("data: ")).toBe(true);
      expect(chunk.endsWith("\n\n")).toBe(true);
    }
  });

  it("the content pieces rebuild the whole answer", () => {
    const pieces = payloads(body)
      .map((payload) => {
        const choices = payload.choices as Array<{
          delta?: { content?: string };
        }>;
        return choices[0]?.delta?.content ?? "";
      })
      .join("");

    expect(pieces).toBe('You said: "hi" (I received 1 message(s))');
  });

  it("sends a usage-only chunk with empty choices before [DONE]", () => {
    const last = payloads(body).at(-1);
    expect(last?.choices).toEqual([]);
    expect(last?.usage).toBeDefined();
  });
});
