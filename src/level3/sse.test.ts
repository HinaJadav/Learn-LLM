import { describe, expect, it } from "vitest";
import { readLine, splitLines } from "./sse.js";

describe("splitLines", () => {
  it("keeps an unfinished line as leftover", () => {
    const { lines, rest } = splitLines('data: {"a":1}\ndata: {"b":');
    expect(lines).toEqual(['data: {"a":1}']);
    expect(rest).toBe('data: {"b":');
  });

  it("returns no lines when nothing is complete yet", () => {
    const { lines, rest } = splitLines("data: {");
    expect(lines).toEqual([]);
    expect(rest).toBe("data: {");
  });

  it("rebuilds a line split across two arrivals", () => {
    const first = splitLines('data: {"finish_rea');
    const second = splitLines(first.rest + 'son":"stop"}\n');
    expect(second.lines).toEqual(['data: {"finish_rea' + 'son":"stop"}']);
  });
});

describe("readLine", () => {
  it("reads the text out of a delta", () => {
    const line = 'data: {"choices":[{"delta":{"content":"You"}}]}';
    expect(readLine(line)?.text).toBe("You");
  });

  it("marks the end on [DONE]", () => {
    expect(readLine("data: [DONE]")).toEqual({ text: "", done: true });
  });

  it("survives a usage-only chunk with empty choices", () => {
    const line =
      'data: {"choices":[],"usage":{"prompt_tokens":20,"completion_tokens":10,"total_tokens":30}}';
    const piece = readLine(line);

    expect(piece?.text).toBe("");
    expect(piece?.usage?.totalTokens).toBe(30);
  });

  it("reads the finish reason", () => {
    const line = 'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}';
    expect(readLine(line)?.finishReason).toBe("stop");
  });

  it("ignores blank lines, comments and broken JSON", () => {
    expect(readLine("")).toBeNull();
    expect(readLine(": keep-alive")).toBeNull();
    expect(readLine("data: {not json")).toBeNull();
  });
});
