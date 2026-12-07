import process from "node:process";
import { readConfig } from "./config.js";
import { sendChat } from "./client.js";
import { readAnswer } from "./reply.js";
import { describeError } from "./errors.js";

const config = readConfig();
const question = process.argv[2] ?? "hi";

console.log(`asking ${config.model} at ${config.baseUrl}: "${question}"\n`);

try {
  const data = await sendChat(config, [{ role: "user", content: question }]);
  const answer = readAnswer(data);

  console.log("answer:", answer.content);
  console.log("finish:", answer.finishReason);
  console.log(
    "tokens:",
    `${answer.usage.promptTokens} in + ${answer.usage.completionTokens} out = ${answer.usage.totalTokens}`,
  );
} catch (error) {
  console.error("Failed:", describeError(error, config.baseUrl));
  process.exitCode = 1;
}
