# Progress and context

Read this at the start of a session to know where I am.

## Background
- I'm Hina, building the ClinicDesk AI voice bot (Gujarati, Hindi, English).
- Lessons 1–5 (audio, WebSocket, VAD, STT/LLM/TTS, echo bot) are done in `HinaJadav/EchoBot`.
- The echo bot build is paused until I've learned the LLM layer here.

## Goal of this repo
Learn the OpenAI-compatible raw API (layer 1) with plain `fetch` in TypeScript.

| Level | Build | Learn |
|---|---|---|
| 0 | Mock server | The API format from the server side |
| 1 | One request | Endpoint, headers, body, response shape, errors |
| 2 | Chat loop | `messages` history: system / user / assistant |
| 3 | Streaming | `stream: true`, SSE lines, tokens as they arrive |
| 4 | Tool calling | `tools`, `tool_calls`, `role: "tool"`, the loop |
| 5 | Switch provider | Same code for mock / Gemini / Sarvam via `.env` |

Providers: mock first → Gemini (free tier) → Sarvam and others, for comparison.

## How I want to work
- I design and write the code myself. Claude guides, asks questions and reviews.
- Short, point-wise answers. Explain new concepts from zero with a small example with numbers.

## Where I am now
- [x] Repo created, `CLAUDE.md` + `.gitignore` committed
- [ ] `npm init -y`, install `typescript tsx @types/node`
- [ ] Design the folder structure: files per level, shared request code, mock server location + port, `.env` / `.env.example` / `.gitignore`
- [ ] Level 0: mock server
