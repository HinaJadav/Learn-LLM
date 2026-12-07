import { readConfig } from "./config.js";

// Step 1: prove the settings come out of .env correctly.
// Step 2 will send the request with them.
const config = readConfig();

console.log("baseUrl:", config.baseUrl);
console.log("model:  ", config.model);
console.log("apiKey: ", config.apiKey.slice(0, 4) + "... (hidden)");
