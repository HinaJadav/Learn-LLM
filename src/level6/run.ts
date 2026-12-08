import process from "node:process";
import { createLlm } from "../llm/index.js";
import { clinicTool, getClinicInfo } from "../level4/clinic.js";

// This file is what EchoBot's code will look like: one import, no HTTP details.
const llm = createLlm();
const question = process.argv[2] ?? "what are your timings?";

console.log(`model: ${llm.config.model}\nyou:   ${question}\n`);

try {
  // 1. Ask, offering the tool.
  const first = await llm.chat([{ role: "user", content: question }], {
    tools: [clinicTool],
  });

  if (first.toolCalls.length === 0) {
    console.log(`bot:   ${first.content}`);
  } else {
    const call = first.toolCalls[0];
    const result = getClinicInfo(call.rawArguments);
    console.log(`tool:  ${call.name}(${call.rawArguments}) -> ${result}`);
    console.log("bot:   (would send this back as a tool message)");
  }

  // 2. Same interface, streamed.
  console.log("\nstreamed:");
  const streamed = await llm.stream([{ role: "user", content: question }], (text) =>
    process.stdout.write(text),
  );

  console.log(`\n\ntokens: ${streamed.usage.totalTokens}`);
} catch (error) {
  console.error("Failed:", llm.explainError(error));
  process.exitCode = 1;
}
