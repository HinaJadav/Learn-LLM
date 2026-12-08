# Reference map: levels 0 to 4

What each level does, what goes in, what comes out, and which function does the work.
Every output here was produced by running the code, not written from memory.

---

## The one idea behind all of it

An LLM call is an ordinary HTTP POST. You send JSON, you get JSON back.
Everything else — memory, streaming, tools — is built on top of that one request
by **changing what you put in the body** and **how you read the reply**.

```
your code  ──POST {model, messages}──▶  provider
           ◀──{choices[0].message.content, usage}──
```

The model is **stateless**. It remembers nothing. Anything that looks like memory
is you re-sending the conversation every time.

---

## Level 0 — mock server

**Purpose:** a fake provider on your machine. No key, no cost, no internet, and you
learn the wire format from the server's side.

**In:** an HTTP POST to `/v1/chat/completions`

```json
{ "model": "mock-model", "messages": [{ "role": "user", "content": "hi" }] }
```

**Out:**

```json
{
  "id": "chatcmpl-mock-1",
  "object": "chat.completion",
  "created": 1733500000,
  "model": "mock-model",
  "choices": [
    {
      "index": 0,
      "message": { "role": "assistant", "content": "You said: \"hi\" (I received 1 message(s))" },
      "finish_reason": "stop"
    }
  ],
  "usage": { "prompt_tokens": 20, "completion_tokens": 14, "total_tokens": 34 }
}
```

**Files:** `src/mock/server.ts`, `src/mock/reply.ts`

| Function / API                   | From        | What it does                           | Why this one                                                     |
| -------------------------------- | ----------- | -------------------------------------- | ---------------------------------------------------------------- |
| `http.createServer(cb)`          | `node:http` | Builds a server; `cb` runs per request | Layer 1: no express, so nothing is hidden from you               |
| `server.listen(port, cb)`        | `node:http` | Binds the port                         | Without it the process exits silently — nothing keeps Node alive |
| `req.on("data", cb)`             | `node:http` | Fires per chunk of the body            | Bodies arrive in pieces; there is no `req.body` in plain Node    |
| `req.on("end", cb)`              | `node:http` | Fires when the body is complete        | The only safe place to `JSON.parse`                              |
| `res.writeHead(status, headers)` | `node:http` | Sets status + headers                  | Must be called before any `write`                                |
| `res.end(string)`                | `node:http` | Sends the body and closes              | Forget it and the client hangs with no error on either side      |
| `JSON.stringify(obj)`            | built-in    | Object → string                        | The network moves bytes, not objects                             |

**Failure modes this level teaches**

- `EADDRINUSE` — only one process may hold a port. Find it:
  `Get-NetTCPConnection -LocalPort 9999 -State Listen`, then `Stop-Process -Id <pid> -Force`.
- A route that never calls `res.end()` hangs the client until timeout. No error anywhere.

---

## Level 1 — one request

**Purpose:** the shape of every LLM call: read config → send → check → parse → print.

**In:** `npm run level1 "my name is Hina"`
**Out:**

```
answer: You said: "my name is Hina" (I received 1 message(s))
finish: stop
tokens: 20 in + 14 out = 34
```

**Files:** `src/level1/config.ts`, `client.ts`, `reply.ts`, `errors.ts`, `run.ts`

### The pipeline

```
readConfig(process.env)   → { baseUrl, apiKey, model }   throws if a var is missing
buildRequest(config, msgs)→ { url, init }                 pure, no network
sendChat(...)             → unknown                       the only risky step
readAnswer(data)          → { content, finishReason, usage }
describeError(err, url)   → one line a human can act on
```

| Function / API         | From                | What it does                          | Why it matters                                                         |
| ---------------------- | ------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| `process.env.X`        | `node:process`      | Reads an environment variable         | Missing → `undefined` → `"Bearer undefined"` → confusing 401           |
| `fetch(url, init)`     | built-in (Node 18+) | Sends the request                     | Layer 1. Rejects **only** on network failure, never on 401/404/500     |
| `response.ok`          | Fetch API           | `true` for 200–299                    | A 401 is a _successful_ fetch. This check is the whole error path      |
| `response.text()`      | Fetch API           | Body as a string                      | Read **before** checking status: error bodies are often HTML, not JSON |
| `JSON.parse(text)`     | built-in            | String → object                       | Wrap in `try`: a 200 can still return an HTML proxy page               |
| `process.exitCode = 1` | `node:process`      | Marks failure, lets Node finish       | `process.exit(1)` can truncate your own last line of output            |
| `error.cause`          | built-in            | The real reason inside `fetch failed` | `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT` live here, not in `.message`  |

### The three-hop problem

The answer sits at `choices[0].message.content` — four chances to hit `undefined`:

```
data → .choices → [0] → .message → .content
```

Reaching straight for it gives `Cannot read properties of undefined (reading 'message')`,
which names neither the cause nor the provider's complaint. `readAnswer` checks each hop
and throws a message that says what actually arrived.

### Real failure output

```
Error: Missing in .env: LLM_API_KEY. Copy .env.example to .env and fill it in.
Failed: Cannot reach http://localhost:9998/v1 — nothing is listening. Start the mock server with: npm run mock
Failed: Cannot resolve the host in http://no-such-host.invalid/v1 — check LLM_BASE_URL in .env.
Failed: LLM call failed: 404 Not Found
{"error":{"message":"No route for /wrong/chat/completions"}}
```

---

## Level 2 — chat loop (memory)

**Purpose:** the model has no memory, so you send the whole conversation every turn.

**In / Out** — real run, two turns:

```
you: my name is Hina
bot: You said: "my name is Hina" (I received 2 message(s))
     (3 in history, 57 tokens this call)

you: what is my name?
bot: You said: "what is my name?" (I received 4 message(s))
     (5 in history, 90 tokens this call)
```

The proof is the count: turn 1 sent **2** messages, turn 2 sent **4**. The history
really goes out each time. Tokens grew 57 → 90 for the same reason.

**Files:** `src/level2/history.ts`, `run.ts`

| Function / API                             | From                     | What it does                   | Why this one                                                          |
| ------------------------------------------ | ------------------------ | ------------------------------ | --------------------------------------------------------------------- |
| `readline.createInterface({input,output})` | `node:readline/promises` | Terminal input                 | The promises version works with `await`; the callback one doesn't     |
| `await terminal.question("you: ")`         | `node:readline/promises` | Reads one line                 | Throws `ERR_USE_AFTER_CLOSE` at EOF — wrap in `try`                   |
| `[...history, message]`                    | built-in                 | Copies and appends             | `push` mutates a history that an in-flight request still refers to    |
| `array.filter(...)` / `slice(-n)`          | built-in                 | Keeps system + last N messages | Without a cap the request grows forever: cost, latency, context limit |

**The three message roles**

| role        | who wrote it | purpose                                  |
| ----------- | ------------ | ---------------------------------------- |
| `system`    | you, once    | sets the bot's job for the whole chat    |
| `user`      | the person   | the question                             |
| `assistant` | the model    | its previous answers — must be sent back |

**Failure mode:** piping input (`echo ... | npm run level2`) closes stdin immediately,
so the second `question()` throws `ERR_USE_AFTER_CLOSE: readline was closed`. The same
happens on `Ctrl+D`. A `try/catch` turns it into a clean exit.

---

## Level 3 — streaming

**Purpose:** start speaking before the model has finished thinking.

**In:** the same body plus `"stream": true`
**Out:** a `text/event-stream` body — plain text lines, connection held open:

```
data: {"choices":[{"delta":{"role":"assistant"}}]}

data: {"choices":[{"delta":{"content":"You"}}]}

data: {"choices":[{"delta":{"content":" said:"}}]}

data: {"choices":[{"delta":{},"finish_reason":"stop"}]}

data: {"choices":[],"usage":{"prompt_tokens":20,"completion_tokens":10,"total_tokens":30}}

data: [DONE]
```

Real timing from `npm run level3`:

```
[+205ms] You
[+272ms]  said:
...
[+871ms]  message(s))
timing: first piece at 205ms, all 11 pieces by 1108ms
```

Non-streamed, the same answer printed nothing until **1108ms**. That 900ms is the
whole reason streaming exists for a voice bot.

**Files:** `src/level3/sse.ts`, `stream.ts`, `run.ts`; mock side `src/mock/stream.ts`

| Function / API                         | From        | What it does                      | Why it matters                                                                                                  |
| -------------------------------------- | ----------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `response.body.getReader()`            | Fetch API   | Reads the body as it arrives      | `response.text()` waits for the whole stream — that's what hides it                                             |
| `await reader.read()`                  | Streams API | `{ done, value }`, value is bytes | The loop stops when `done` is true                                                                              |
| `new TextDecoder()`                    | built-in    | Bytes → text                      | Needed because `value` is a `Uint8Array`                                                                        |
| `decoder.decode(value, {stream:true})` | built-in    | Decodes, holding partial chars    | A Gujarati character is 3 bytes; a chunk can split it. Without this, Hindi/Gujarati text gets mangled at random |
| `buffer.split("\n")` + keep last piece | built-in    | Whole lines + leftover            | **Trap:** the network cuts lines in half                                                                        |

### The two traps, concretely

**1. Split lines.** The mock deliberately writes every event in two halves:

```
arrival 1:  'data: {"finish_rea'      → lines: []      rest: 'data: {"finish_rea'
arrival 2:  rest + 'son":"stop"}\n'   → lines: [whole] rest: ''
```

Rule: **the last piece after splitting on `\n` is never complete** — if it were, a `\n`
would follow it. Keep it, glue the next arrival onto it.

**2. `choices: []` on the usage chunk.** Reading `choices[0].delta` there throws
`Cannot read properties of undefined` — and it happens on the _last_ chunk, so your
answer looks complete and then the program dies.

**3. `data: [DONE]` is not JSON.** `JSON.parse` gives `Unexpected token 'D'`.

### Streaming vs not

|            | normal                       | streamed                                   |
| ---------- | ---------------------------- | ------------------------------------------ |
| field      | `message.content` (complete) | `delta.content` (a fragment)               |
| arrival    | one object at the end        | many events as produced                    |
| first word | 1108ms                       | 205ms                                      |
| end marker | the response closing         | `finish_reason`, then usage, then `[DONE]` |

---

## Level 4 — tool calling

**Purpose:** the model asks _your code_ for facts it must not invent.

**In:** the same body plus a `tools` array describing what it may call.
**Out, round 1** — note `content` is `null`:

```json
"message": {
  "role": "assistant",
  "content": null,
  "tool_calls": [{ "id": "call_1", "type": "function",
    "function": { "name": "getClinicInfo", "arguments": "{\"field\":\"timings\"}" } }]
},
"finish_reason": "tool_calls"
```

**You run the function**, then send round 2 with three messages: your question, the
model's request, and your result as `{role: "tool", tool_call_id: "call_1", content: "..."}`.

**Out, round 2:**

```json
"message": { "role": "assistant", "content": "Here you go: Mon-Sat 9am to 6pm, closed Sunday" },
"finish_reason": "stop"
```

Real run:

```
you:  what are your timings?

tool: getClinicInfo({"field":"timings"}) -> Mon-Sat 9am to 6pm, closed Sunday
bot:  Here you go: Mon-Sat 9am to 6pm, closed Sunday

(answered in 2 round(s))
```

Asking `"hello"` answers in **1** round — the model decides whether a tool is needed.

**Files:** `src/level4/clinic.ts`, `toolCalls.ts`, `run.ts`; mock side `src/mock/tools.ts`

| Piece                 | What it is                               | Why it matters                                                         |
| --------------------- | ---------------------------------------- | ---------------------------------------------------------------------- |
| `tools: [...]`        | JSON Schema describing name + parameters | The model can only ask for tools you offered                           |
| `finish_reason`       | `"tool_calls"` instead of `"stop"`       | Check this **before** reading content — content is `null`              |
| `function.arguments`  | a **JSON string**, written by the model  | **Trap:** `arguments.field` is `undefined`. `JSON.parse` it in a `try` |
| `id` / `tool_call_id` | links your answer to its question        | Wrong or missing → the provider rejects the whole request              |
| who executes          | **your code**, never the model           | A booking tool books for real. The model only names it                 |
| `MAX_ROUNDS`          | a cap on the loop                        | Models can call a tool forever. On a real provider that's a real bill  |

**Why tool errors are returned as text, not thrown:**
`getClinicInfo('{"field":"doctors"}')` returns
`Error: unknown field "doctors". Use timings, address or phone.`
The model reads that and retries with a valid field. Throwing kills the run and teaches
the model nothing.

---

## Level 5 — providers

**Purpose:** run the _same code_ against different providers and measure what actually
matters for a voice bot. No new protocol here — this level is about proving the
abstraction holds, and about numbers.

**In:** `npm run level5 mock` (the label is just the row name; the provider comes from `.env`)
**Out:** a markdown row, ready to paste into docs:

```
| provider | model      | first piece | total  | tokens | tool calls | note |
| -------- | ---------- | ----------- | ------ | ------ | ---------- | ---- |
| mock     | mock-model | 221ms       | 1154ms | 44     | yes        | stop |

waiting before the first word: 19% of the total
```

**Files:** `src/level5/measure.ts`, `run.ts`

### What it measures, and why those three things

| Measurement     | How                                          | Why it decides the provider                                                    |
| --------------- | -------------------------------------------- | ------------------------------------------------------------------------------ |
| **first piece** | `Date.now()` at the first `onPiece` callback | How long the caller hears silence. The number that makes or breaks a voice bot |
| **total**       | `Date.now()` when the stream ends            | Cost of the whole turn; matters less than the first piece                      |
| **tool calls**  | send `tools`, check `readToolCalls().length` | Many providers claim OpenAI compatibility and quietly ignore `tools`           |

`waitShare` turns the first two into one honest number: the share of the wait spent
staring at nothing. 19% on the mock; on a real model it is usually much higher.

| Function / API          | From     | What it does                       | Why this one                                                         |
| ----------------------- | -------- | ---------------------------------- | -------------------------------------------------------------------- |
| `Date.now()`            | built-in | Milliseconds since the epoch       | Enough precision for network timing; `performance.now()` is overkill |
| `new URL(str).hostname` | built-in | Pulls the host out of the base URL | Gives the row a sensible default label from `.env`                   |
| `streamChat(...)`       | level 3  | Reused unchanged                   | The point of the level: no provider-specific code                    |
| `readToolCalls(...)`    | level 4  | Reused unchanged                   | Same                                                                 |

### The real lesson: where provider differences are allowed to live

`CLAUDE.md` says one format inside the code, provider details only in `.env` or an adapter.
Switching provider must be **three lines in `.env`** and nothing else:

```
LLM_BASE_URL=...
LLM_API_KEY=...
LLM_MODEL=...
```

If a provider ever forces an `if (provider === "gemini")` into `client.ts`, the abstraction
has leaked and that belongs in an adapter instead — which is exactly what level 6 builds.

### What differs between providers (from their docs — not yet run here)

| Provider | Base URL for `.env`                                       | Notes                                                                                                                                                          |
| -------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gemini   | `https://generativelanguage.googleapis.com/v1beta/openai` | OpenAI-compatible Chat Completions; `Authorization: Bearer <key>`. Gemini-only features go through `extra_body`                                                |
| Sarvam   | `https://api.sarvam.ai/v1` or `/v2`                       | Two routes: `/v1` for their flagship models, `/v2` for open-weight ones. Native header is `api-subscription-key`, and `Authorization: Bearer` is also accepted |

**Model names change often.** Check the provider's current model list before putting one
in `LLM_MODEL` — a stale name fails as a 404 or a "model not found" error, not as
anything obviously about the name.

### Things to expect when a real key goes in

- **Usage may be missing while streaming.** Our mock always sends a usage chunk. Real
  providers often omit it unless asked (OpenAI wants `stream_options: {include_usage: true}`).
  `readAnswer` and `sse.ts` already default usage to `0` rather than throwing, so a missing
  usage shows as `0` tokens — not a crash, but don't read it as "free".
- **Tool calls may stream too.** In a streamed reply, `arguments` arrives in fragments
  across chunks: join every piece first, then `JSON.parse` — trap #1 in `CLAUDE.md`.
  Our level 4 is non-streamed, so this isn't handled yet.
- **A wrong key is a 401, not a network error.** That path already prints the provider's
  own body: `LLM call failed: 401 ...`.

### Not verified

Everything in this section above the provider table was produced by running the code
against the mock. The two provider rows come from their published docs; no Gemini or
Sarvam key has been used in this repo yet, so real latency, real tool-call behaviour and
Gujarati/Hindi quality are all still unmeasured.

Sources: [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai),
[Sarvam chat completions](https://docs.sarvam.ai/api/token-factory/chat-completions)

---

## Level 6 — the bridge

**Purpose:** hide levels 1 to 5 behind one small interface, so EchoBot imports a
single thing and never sees HTTP, SSE or provider names.

**In:** `npm run level6 "what are your timings?"`
**Out:**

```
you:   what are your timings?

tool:  getClinicInfo({"field":"timings"}) -> Mon-Sat 9am to 6pm, closed Sunday
bot:   (would send this back as a tool message)

streamed:
You said: "what are your timings?" (I received 1 message(s))

tokens: 41
```

**Files:** `src/llm/index.ts` (the interface), `src/level6/run.ts` (how a caller uses it)

### The whole public surface

```ts
const llm = createLlm(); // config comes from .env

await llm.chat(messages, { tools }); // → { content, finishReason, usage, toolCalls }
await llm.stream(messages, onPiece); // → same shape; onPiece fires per fragment
llm.explainError(error); // → one readable line
llm.config; // → what .env resolved to
```

Four things. No `fetch`, no `choices[0]`, no `data:` lines, no provider names.

| Decision                                       | Why                                                                                                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `chat` returns `toolCalls` instead of throwing | A tool request has `content: null`, which `readAnswer` rejects. Callers check `toolCalls.length` — a normal branch should not be an exception |
| `createLlm(config, fetchFn)` takes both        | The same injection seam as the rest of the repo: the facade's tests cover chat, streaming, tools and errors with no server and no `.env`      |
| `explainError` is part of the interface        | EchoBot should not have to know what `error.cause.code` means                                                                                 |
| Nothing provider-specific inside               | Switching provider stays three lines of `.env`. The day a provider needs an `if`, it belongs in an adapter, not here                          |

### Why a facade at all

Without it, EchoBot would import `sendChat`, `readAnswer`, `streamChat`, `readToolCalls`
and `describeError` separately — five imports that all have to be updated together when
anything changes. One `createLlm` means the voice pipeline has a single, stable seam.

### Still missing

- **Tool calls while streaming.** `arguments` arrive in fragments across chunks: join
  every piece, then `JSON.parse` — trap #1 in `CLAUDE.md`. Level 4 is non-streamed, so
  this is unhandled.
- **The tool loop inside `chat`.** Level 4's `run.ts` does the full round-trip loop; the
  facade exposes one round and leaves the loop to the caller.
- **No retry or timeout anywhere.** A real provider will hang eventually.

---

## The whole stack in one table

| Level | Added to the request | New thing in the reply             | New risk                         |
| ----- | -------------------- | ---------------------------------- | -------------------------------- |
| 1     | `model`, `messages`  | `choices[0].message.content`       | 4xx is not an exception          |
| 2     | the whole history    | —                                  | cost and context grow every turn |
| 3     | `stream: true`       | `delta`, `[DONE]`, empty `choices` | split lines, split characters    |
| 4     | `tools`              | `tool_calls`, `content: null`      | `arguments` is a string          |
| 5     | nothing new          | nothing new                        | the abstraction leaking          |
| 6     | nothing new          | nothing new                        | one seam for everything above    |

## Commands

```powershell
npm run mock      # terminal 1, leave running
npm run level1    # one request
npm run level2    # chat loop
npm run level3    # streaming, with timestamps
npm run level4    # tool calling
npm run level5    # measure a provider
npm run level6    # the facade EchoBot will import
npm run check     # typecheck + lint + format + tests
```
