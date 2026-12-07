import process from "node:process";
import readline from "node:readline/promises";
import { readConfig } from "../level1/config.js";
import { sendChat } from "../level1/client.js";
import { readAnswer } from "../level1/reply.js";
import { describeError } from "../level1/errors.js";
import { addMessage, startHistory, trimHistory } from "./history.js";

const MAX_MESSAGES = 10;

const config = readConfig();
let history = startHistory("You are ClinicDesk, a short and polite clinic receptionist.");

const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log(`chatting with ${config.model}. type "exit" to quit.\n`);

for (;;) {
  let line: string;

  try {
    line = (await terminal.question("you: ")).trim();
  } catch {
    // stdin ended: Ctrl+D, or piped input ran out.
    break;
  }

  if (line === "") {
    continue;
  }
  if (line === "exit" || line === "quit") {
    break;
  }

  history = addMessage(history, { role: "user", content: line });

  try {
    // The LLM remembers nothing: the whole history goes with every call.
    const data = await sendChat(config, trimHistory(history, MAX_MESSAGES));
    const answer = readAnswer(data);

    history = addMessage(history, {
      role: "assistant",
      content: answer.content,
    });

    console.log(`bot: ${answer.content}`);
    console.log(
      `     (${history.length} in history, ${answer.usage.totalTokens} tokens this call)\n`,
    );
  } catch (error) {
    console.error("Failed:", describeError(error, config.baseUrl), "\n");
  }
}

terminal.close();
console.log("bye");
