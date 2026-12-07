import http from "node:http";
import process from "node:process";

const PORT = Number(process.env.MOCK_PORT ?? 9999);

// The fixed reply. Same shape a real OpenAI-compatible provider sends.
const reply = {
  id: "chatcmpl-mock-1",
  object: "chat.completion",
  created: 1733500000,
  model: "mock-model",
  choices: [
    {
      index: 0,
      message: { role: "assistant", content: "Hello from the mock server" },
      finish_reason: "stop",
    },
  ],
  usage: { prompt_tokens: 9, completion_tokens: 5, total_tokens: 14 },
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  if (req.method === "POST" && req.url === "/v1/chat/completions") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      console.log("request body:", body);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(reply));
    });

    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: { message: `No route for ${req.url}` } }));
});

server.listen(PORT, () => {
  console.log(`Mock LLM server listening on http://localhost:${PORT}`);
});
