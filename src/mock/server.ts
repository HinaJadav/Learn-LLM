import http from "node:http";
import process from "node:process";
import { buildMockReply } from "./reply.js";
import { buildMockChunks, wantsStream } from "./stream.js";
import { buildToolReply } from "./tools.js";

const PORT = Number(process.env.MOCK_PORT ?? 9999);

/**
 * Writes the chunks one piece at a time. Each SSE event is cut in half across
 * two writes on purpose: a real network does this, and a client that parses
 * whatever arrives instead of buffering until "\n" will break on it.
 */
function streamReply(body: string, res: http.ServerResponse): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const pieces = buildMockChunks(body).flatMap((chunk) => {
    const cut = Math.ceil(chunk.length / 2);
    return [chunk.slice(0, cut), chunk.slice(cut)];
  });

  let index = 0;

  const timer = setInterval(() => {
    if (index >= pieces.length) {
      clearInterval(timer);
      res.end();
      return;
    }

    res.write(pieces[index]);
    index++;
  }, 30);

  res.on("close", () => clearInterval(timer));
}

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  if (req.method === "POST" && req.url === "/v1/chat/completions") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      console.log("request body:", body);

      if (wantsStream(body)) {
        streamReply(body, res);
        return;
      }

      // A tool reply when the question needs one, otherwise the plain echo.
      const toolReply = buildToolReply(body);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(toolReply ?? buildMockReply(body)));
    });

    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: { message: `No route for ${req.url}` } }));
});

server.listen(PORT, () => {
  console.log(`Mock LLM server listening on http://localhost:${PORT}`);
});
