import type { ChatMessage } from "../level1/client.js";

/** Starts a conversation with the system message that sets the bot's role. */
export function startHistory(systemPrompt: string): ChatMessage[] {
  return [{ role: "system", content: systemPrompt }];
}

/** Returns a new history with the message added. Never mutates the old one. */
export function addMessage(history: ChatMessage[], message: ChatMessage): ChatMessage[] {
  return [...history, message];
}

/**
 * Keeps the system message plus the most recent `maxMessages` others.
 * Every call re-sends the whole history, so without a cap the request
 * grows forever: slower, dearer, and eventually over the context window.
 */
export function trimHistory(history: ChatMessage[], maxMessages: number): ChatMessage[] {
  const system = history.filter((message) => message.role === "system");
  const rest = history.filter((message) => message.role !== "system");

  if (rest.length <= maxMessages) {
    return [...system, ...rest];
  }

  return [...system, ...rest.slice(rest.length - maxMessages)];
}
