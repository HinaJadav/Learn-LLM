import process from "node:process";

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

type Env = Record<string, string | undefined>;

/**
 * Reads the three LLM settings from the environment.
 * Throws if any is missing, so a typo in .env fails here with a clear
 * message instead of later as a confusing 401 from the provider.
 */
export function readConfig(env: Env = process.env): LlmConfig {
  const baseUrl = env.LLM_BASE_URL;
  const apiKey = env.LLM_API_KEY;
  const model = env.LLM_MODEL;

  const missing: string[] = [];
  if (!baseUrl) {
    missing.push("LLM_BASE_URL");
  }
  if (!apiKey) {
    missing.push("LLM_API_KEY");
  }
  if (!model) {
    missing.push("LLM_MODEL");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing in .env: ${missing.join(", ")}. Copy .env.example to .env and fill it in.`,
    );
  }

  return {
    // Trailing slash would make the URL .../v1//chat/completions
    baseUrl: baseUrl!.replace(/\/+$/, ""),
    apiKey: apiKey!,
    model: model!,
  };
}
