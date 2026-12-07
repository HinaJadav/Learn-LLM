import { readConfig } from "./config.js";
import { sendChat } from "./client.js";

const config = readConfig();

console.log("baseUrl:", config.baseUrl);
console.log("model:  ", config.model);
console.log("apiKey: ", config.apiKey.slice(0, 4) + "... (hidden)");

// Step 2: send it. Step 3 will pull out the answer and the token usage.
const data = await sendChat(config, [{ role: "user", content: "hi" }]);

console.log("\nraw reply:");
console.log(JSON.stringify(data, null, 2));
