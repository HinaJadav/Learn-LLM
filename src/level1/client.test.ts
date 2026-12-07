import { describe, expect, it } from "vitest";
import { buildRequest, sendChat, type ChatMessage } from "./client.js";

const config = {
  baseUrl: "http://localhost:9999/v1",
  apiKey: "test-key",
  model: "mock-model",
};

const messages: ChatMessage[] = [{ role: "user", content: "hi" }];

/** A stand-in for fetch, so no test touches the network. */
function fakeFetch(status: number, body: string): typeof fetch {
  return async () => new Response(body, { status, statusText: status === 200 ? "OK" : "Error" });
}

describe("buildRequest", () => {
  it("posts to /chat/completions with the key and model", () => {
    const { url, init } = buildRequest(config, messages);

    expect(url).toBe("http://localhost:9999/v1/chat/completions");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer test-key");
    expect(JSON.parse(init.body)).toEqual({
      model: "mock-model",
      messages: [{ role: "user", content: "hi" }],
    });
  });
});

describe("sendChat", () => {
  it("returns the parsed body on 200", async () => {
    const fetchFn = fakeFetch(200, '{"id":"chatcmpl-mock-1"}');
    await expect(sendChat(config, messages, fetchFn)).resolves.toEqual({
      id: "chatcmpl-mock-1",
    });
  });

  it("throws with status and body on an error status", async () => {
    const fetchFn = fakeFetch(401, '{"error":{"message":"bad key"}}');
    await expect(sendChat(config, messages, fetchFn)).rejects.toThrow(/401[\s\S]*bad key/);
  });

  it("throws a clear error when the body is not JSON", async () => {
    const fetchFn = fakeFetch(200, "<html>proxy page</html>");
    await expect(sendChat(config, messages, fetchFn)).rejects.toThrow(/not JSON/);
  });
});
