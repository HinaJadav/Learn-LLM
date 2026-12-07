import { describe, expect, it } from "vitest";
import { describeError } from "./errors.js";

const url = "http://localhost:9999/v1";

function withCause(code: string): Error {
  return new Error("fetch failed", { cause: { code } });
}

describe("describeError", () => {
  it("explains a refused connection and names the fix", () => {
    expect(describeError(withCause("ECONNREFUSED"), url)).toMatch(
      /nothing is listening.*npm run mock/,
    );
  });

  it("explains an unknown host", () => {
    expect(describeError(withCause("ENOTFOUND"), url)).toMatch(/Cannot resolve the host/);
  });

  it("explains a timeout", () => {
    expect(describeError(withCause("ETIMEDOUT"), url)).toMatch(/in time/);
  });

  it("passes other messages through unchanged", () => {
    const error = new Error("LLM call failed: 401 Unauthorized");
    expect(describeError(error, url)).toBe("LLM call failed: 401 Unauthorized");
  });

  it("handles a thrown non-Error", () => {
    expect(describeError("boom", url)).toMatch(/not an Error: boom/);
  });
});
