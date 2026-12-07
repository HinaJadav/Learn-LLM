# Progress and context

Read this at the start of a session to know where I am.

## Background

- I'm Hina, building the ClinicDesk AI voice bot (Gujarati, Hindi, English).
- Lessons 1–5 (audio, WebSocket, VAD, STT/LLM/TTS, echo bot) are done in `HinaJadav/EchoBot`.
- The echo bot build is paused until I've learned the LLM layer here.

## Goal of this repo

Learn the OpenAI-compatible raw API (layer 1) with plain `fetch` in TypeScript, and be strong in **both** understanding and building.

## The flow

```
SETUP ─▶ L0 MOCK ─▶ L1 ONE REQUEST ─▶ L2 CHAT ─▶ L3 STREAMING ─▶ L4 TOOLS ─▶ L5 PROVIDERS ─▶ L6 BRIDGE
 tools    fake LLM    talk to it        memory     words live      LLM asks     real LLMs        reuse in
          server      once                                        your code    compared         EchoBot
```

## The parts

| #   | Part                                                                        | Why                                                         | Done when                                                                  |
| --- | --------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| S   | Setup: npm, TypeScript, tsconfig, `.env` / `.env.example`, my folder design | Clean base before code                                      | Setup committed; folder tree reviewed                                      |
| 0   | Mock server: fake `/v1/chat/completions` returning fixed JSON               | Free testing, no key; learn the format from the server side | A request gets the fixed reply                                             |
| 1   | One request: fetch → parse → print answer + token usage; handle errors      | The basic shape of every LLM call                           | Prints the answer; a wrong key shows a clear error                         |
| 2   | Chat loop: terminal chat keeping `messages` history                         | The LLM has no memory; send the history every time          | It remembers my name in the 2nd question                                   |
| 3   | Streaming: `stream: true`, read SSE lines, print words as they come         | The voice bot needs the first words fast                    | Words appear one by one; `[DONE]` handled                                  |
| 4   | Tool calling: `getClinicInfo`; run it; send the result back; loop           | The LLM asks, my code answers (bookings later)              | "What are the timings?" → tool runs → correct answer                       |
| 5   | Providers: same code with Gemini, then Sarvam                               | Real quality, speed and cost                                | Comparison table: first-token time, tool calls OK?, Gujarati/Hindi quality |
| 6   | Bridge: clean `llm.ts` (one interface + adapters)                           | Plug into EchoBot step 3                                    | EchoBot can import and use it                                              |

## Pattern for every level (learn + build in parallel)

1. **Learn:** the concept from zero, a small example with numbers, the "why" and the failure mode.
2. **Build:** I write the code from a task + hints. Claude reviews; no ready-made solution.
3. **Check:** run it and compare against "Done when".
4. **Explain back:** answer 2–3 interview questions in my own words.
5. **Record:** tick the box below; add learnings to `docs/notes/`.

## How I want to work

- I design and write the code myself. Claude guides, asks questions and reviews.
- Short, sharp, point-wise answers. New concepts from zero with a small example with numbers.

## Where I am now

- [x] Repo created, `CLAUDE.md` + `.gitignore` + this doc committed
- [ ] S: setup + folder design ← current
- [ ] 0: mock server
- [ ] 1: one request
- [ ] 2: chat loop
- [ ] 3: streaming
- [ ] 4: tool calling
- [ ] 5: providers compared
- [ ] 6: bridge to EchoBot
