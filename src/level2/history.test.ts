import { describe, expect, it } from "vitest";
import { addMessage, startHistory, trimHistory } from "./history.js";
import type { ChatMessage } from "../level1/client.js";

const system = "You are ClinicDesk.";

function turns(count: number): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (let i = 1; i <= count; i++) {
    messages.push({ role: "user", content: `q${i}` });
    messages.push({ role: "assistant", content: `a${i}` });
  }
  return messages;
}

describe("startHistory", () => {
  it("begins with the system message", () => {
    expect(startHistory(system)).toEqual([{ role: "system", content: system }]);
  });
});

describe("addMessage", () => {
  it("appends without changing the original array", () => {
    const before = startHistory(system);
    const after = addMessage(before, { role: "user", content: "hi" });

    expect(after).toHaveLength(2);
    expect(before).toHaveLength(1);
  });
});

describe("trimHistory", () => {
  it("keeps everything when under the cap", () => {
    const history = [...startHistory(system), ...turns(2)];
    expect(trimHistory(history, 10)).toHaveLength(5);
  });

  it("keeps the system message and drops the oldest turns", () => {
    const history = [...startHistory(system), ...turns(5)];
    const trimmed = trimHistory(history, 4);

    expect(trimmed).toHaveLength(5);
    expect(trimmed[0]).toEqual({ role: "system", content: system });
    expect(trimmed.map((message) => message.content)).toEqual([system, "q4", "a4", "q5", "a5"]);
  });
});
