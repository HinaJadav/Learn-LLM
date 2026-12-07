/** Turns a thrown value into one line a human can act on. */
export function describeError(error: unknown, baseUrl: string): string {
  if (!(error instanceof Error)) {
    return `Something was thrown that is not an Error: ${String(error)}`;
  }

  // fetch wraps the real network reason in .cause
  const cause = error.cause;
  const code =
    typeof cause === "object" && cause !== null && "code" in cause
      ? String((cause as { code: unknown }).code)
      : "";

  if (code === "ECONNREFUSED") {
    return `Cannot reach ${baseUrl} — nothing is listening. Start the mock server with: npm run mock`;
  }

  if (code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return `Cannot resolve the host in ${baseUrl} — check LLM_BASE_URL in .env.`;
  }

  if (code === "ETIMEDOUT" || error.name === "TimeoutError") {
    return `No answer from ${baseUrl} in time — the provider is slow or unreachable.`;
  }

  return error.message;
}
