import type { LlmConfig } from "./config.js";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Builds the URL and fetch options. Pure, so a test can check the shape. */
export function buildRequest(
  config: LlmConfig,
  messages: ChatMessage[],
  options: { stream?: boolean; tools?: unknown[] } = {},
) {
  const payload = {
    model: config.model,
    messages,
    ...(options.stream ? { stream: true } : {}),
    ...(options.tools ? { tools: options.tools } : {}),
  };

  return {
    url: `${config.baseUrl}/chat/completions`,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(payload),
    },
  };
}

/** Sends the request and returns the parsed JSON body. */
export async function sendChat(
  config: LlmConfig,
  messages: ChatMessage[],
  fetchFn: typeof fetch = fetch,
  options: { tools?: unknown[] } = {},
): Promise<unknown> {
  const { url, init } = buildRequest(config, messages, options);
  const response = await fetchFn(url, init);

  // Read as text first: an error body is often HTML, not JSON.
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`LLM call failed: ${response.status} ${response.statusText}\n${text}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Reply was not JSON:\n${text.slice(0, 200)}`);
  }
}
