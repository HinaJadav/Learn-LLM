import process from "node:process";
import { readConfig } from "../level1/config.js";
import { sendChat } from "../level1/client.js";
import { describeError } from "../level1/errors.js";
import { streamChat } from "../level3/stream.js";
import { clinicTool } from "../level4/clinic.js";
import { readToolCalls } from "../level4/toolCalls.js";
import { formatTable, waitShare, type Measurement } from "./measure.js";

const config = readConfig();
const provider = process.argv[2] ?? new URL(config.baseUrl).hostname;
const question = "What are your clinic timings?";

console.log(`measuring ${config.model} at ${config.baseUrl}\n`);

try {
  // 1. Streamed call: how long until the first piece of text?
  const started = Date.now();
  let firstPieceMs = 0;

  const streamed = await streamChat(config, [{ role: "user", content: question }], () => {
    if (firstPieceMs === 0) {
      firstPieceMs = Date.now() - started;
    }
  });

  const totalMs = Date.now() - started;

  // 2. Same question with tools offered: does it ask for the tool?
  const data = await sendChat(config, [{ role: "user", content: question }], undefined, {
    tools: [clinicTool],
  });

  const row: Measurement = {
    provider,
    model: config.model,
    firstPieceMs,
    totalMs,
    totalTokens: streamed.usage.totalTokens,
    toolCalls: readToolCalls(data).length > 0 ? "yes" : "no",
    note: streamed.finishReason,
  };

  console.log(formatTable([row]));
  console.log(`\nwaiting before the first word: ${waitShare(row)} of the total`);
  console.log(`answer: ${streamed.content.slice(0, 120)}`);
} catch (error) {
  console.error("Failed:", describeError(error, config.baseUrl));
  process.exitCode = 1;
}
