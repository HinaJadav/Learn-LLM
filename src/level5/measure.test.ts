import { describe, expect, it } from "vitest";
import { formatTable, waitShare, type Measurement } from "./measure.js";

const row: Measurement = {
  provider: "mock",
  model: "mock-model",
  firstPieceMs: 205,
  totalMs: 1108,
  totalTokens: 44,
  toolCalls: "yes",
  note: "local",
};

describe("formatTable", () => {
  it("writes a markdown table with a header and a separator", () => {
    const lines = formatTable([row]).split("\n");

    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("provider");
    expect(lines[1].startsWith("| ---")).toBe(true);
    expect(lines[2]).toContain("mock-model");
  });

  it("lines the columns up with the widest value", () => {
    const wide: Measurement = { ...row, provider: "a-very-long-provider" };
    const lines = formatTable([row, wide]).split("\n");

    const widths = lines.map((line) => line.length);
    expect(new Set(widths).size).toBe(1);
  });
});

describe("waitShare", () => {
  it("says how much of the wait comes before the first piece", () => {
    expect(waitShare(row)).toBe("19%");
  });

  it("does not divide by zero", () => {
    expect(waitShare({ ...row, totalMs: 0 })).toBe("0%");
  });
});
