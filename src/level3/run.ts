import process from "node:process";
import { readConfig } from "../level1/config.js";
import { describeError } from "../level1/errors.js";
import { streamChat } from "./stream.js";

const config = readConfig();
const question = process.argv[2] ?? "hello there, how are you today?";

console.log(`asking ${config.model}: "${question}"\n`);

const started = Date.now();
let firstPieceAt = 0;
let pieces = 0;

try {
  const result = await streamChat(config, [{ role: "user", content: question }], (text) => {
    if (firstPieceAt === 0) {
      firstPieceAt = Date.now() - started;
    }
    pieces++;
    // write, not log: no newline, so the answer grows on one line
    process.stdout.write(`[+${Date.now() - started}ms] ${text}\n`);
  });

  console.log(`\nanswer: ${result.content}`);
  console.log(`finish: ${result.finishReason}`);
  console.log(
    `tokens: ${result.usage.promptTokens} in + ${result.usage.completionTokens} out = ${result.usage.totalTokens}`,
  );
  console.log(
    `timing: first piece at ${firstPieceAt}ms, all ${pieces} pieces by ${Date.now() - started}ms`,
  );
} catch (error) {
  console.error("Failed:", describeError(error, config.baseUrl));
  process.exitCode = 1;
}
