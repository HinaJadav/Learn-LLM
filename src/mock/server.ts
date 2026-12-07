import http from "node:http";
import process from "node:process";
import { buildMockReply } from "./reply.js";

const PORT = Number(process.env.MOCK_PORT ?? 9999);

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
      res.end(JSON.stringify(buildMockReply(body)));
    });

    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: { message: `No route for ${req.url}` } }));
});

server.listen(PORT, () => {
  console.log(`Mock LLM server listening on http://localhost:${PORT}`);
});
