import process from "node:process";
import { readConfig } from "../level1/config.js";
import { sendChat } from "../level1/client.js";
import { readAnswer } from "../level1/reply.js";
import { describeError } from "../level1/errors.js";
import { clinicTool, getClinicInfo } from "./clinic.js";
import { readToolCalls } from "./toolCalls.js";

const MAX_ROUNDS = 4;

const config = readConfig();
const question = process.argv[2] ?? "what are your timings?";

// Tool results are extra message roles, so this history is looser than level 2's.
const messages: unknown[] = [{ role: "user", content: question }];

console.log(`you:  ${question}\n`);

try {
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const data = await sendChat(config, messages as never, undefined, { tools: [clinicTool] });

    const calls = readToolCalls(data);

    if (calls.length === 0) {
      console.log(`bot:  ${readAnswer(data).content}`);
      console.log(`\n(answered in ${round} round(s))`);
      break;
    }

    // Keep the model's own request in the history: it must see what it asked.
    messages.push({
      role: "assistant",
      content: null,
      tool_calls: calls.map((call) => ({
        id: call.id,
        type: "function",
        function: { name: call.name, arguments: call.rawArguments },
      })),
    });

    for (const call of calls) {
      const result =
        call.name === "getClinicInfo"
          ? getClinicInfo(call.rawArguments)
          : `Error: no tool named ${call.name}`;

      console.log(`tool: ${call.name}(${call.rawArguments}) -> ${result}`);
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: result,
      });
    }
  }
} catch (error) {
  console.error("Failed:", describeError(error, config.baseUrl));
  process.exitCode = 1;
}
