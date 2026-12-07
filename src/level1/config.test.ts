import { describe, expect, it } from "vitest";
import { readConfig } from "./config.js";

const full = {
  LLM_BASE_URL: "http://localhost:9999/v1",
  LLM_API_KEY: "test-key",
  LLM_MODEL: "mock-model",
};

describe("readConfig", () => {
  it("reads the three settings", () => {
    expect(readConfig(full)).toEqual({
      baseUrl: "http://localhost:9999/v1",
      apiKey: "test-key",
      model: "mock-model",
    });
  });

  it("drops a trailing slash from the base URL", () => {
    const config = readConfig({ ...full, LLM_BASE_URL: "http://host/v1/" });
    expect(config.baseUrl).toBe("http://host/v1");
  });

  it("names every missing setting", () => {
    expect(() => readConfig({ LLM_MODEL: "mock-model" })).toThrow(/LLM_BASE_URL, LLM_API_KEY/);
  });

  it("treats an empty string as missing", () => {
    expect(() => readConfig({ ...full, LLM_API_KEY: "" })).toThrow(/LLM_API_KEY/);
  });
});
