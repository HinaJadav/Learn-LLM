# CLAUDE.md

Learn-LLM: a TypeScript learning repo for calling LLMs through the OpenAI-compatible raw HTTP API (layer 1), built level by level for the ClinicDesk AI voice bot.

## How we work

- Agree the approach before building anything beyond a contained bug fix. Direct instructions ("add X", "fix Y") don't need re-confirming.
- Write at most 80 lines of code per step, then stop and let me review before continuing.
- Prefer plain, readable code like the existing code: no clever one-liners or dense chained expressions.
- When work touches a new LLM/API concept, explain the "why" and the failure mode. Learning it is part of the deliverable.
- Record project learnings in `docs/`, not in personal memory.
- Before writing a cause or a fix into any doc, run the command that proves it. A wrong explanation in docs is worse than none: everyone after you trusts it.
- Never `git commit` or `git push` on your own. Edit files, then stop. I drive git in three separate steps, one word each — do only the step I asked for, then wait:
  - "commit note" → reply with the commit message only, one line, nothing else. No git command, no diff, no explanation. Also end every finished step with this line unasked, so I can review and say "commit".
  - "commit" → make that commit. Reply with one short line.
  - "push" → push it. Reply with one short line.
- Start every fix or explanation with two lines, in this order, each one simple sentence I can grasp at a glance:
  - `PROBLEM: "..."` — what is wrong.
  - `SOLUTION: "..."` — what fixes it.
- End every step with a command I can run myself to watch it work (`npm run <level>`), plus the real output you got. Prove the failure path too, not only the happy one.
- Keep replies short. Don't re-list what I can already see, don't restate the diff, don't add caveats or next-step menus I didn't ask for.
- Ask before anything that uses a real API key or costs money (Gemini, Sarvam, other providers).

## Done means

- `npm run check` passes: typecheck (`tsc --noEmit`), lint (ESLint), format check (Prettier) and tests (Vitest).
- Every new function with logic has a Vitest test next to it (`*.test.ts`).
- The level's script runs against the mock server, and you show the real output.
- Say what you could not verify (e.g. no real Gemini/Sarvam key in your environment).

## Rules

- Plain `fetch` only (layer 1). No `openai` SDK, no agent frameworks, unless we decide it together.
- One provider format inside the code: OpenAI-compatible `/chat/completions`. Provider-specific details only in adapters/config.
- Switch provider through `.env` only (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`), never by editing code.
- Keys live only in `.env`, which is gitignored. `.env.example` holds placeholders and is committed.
- Commits: author `Hina Jadav <hina212002@gmail.com>`; no Claude/AI attribution lines. Short, present-tense messages.
- Windows machine: give commands that work in PowerShell / the VS Code terminal.
- ES modules with `NodeNext`: relative imports end in `.js` even for `.ts` files (`import { x } from "./llm.js"`).
- Keep `typescript` on `~6.0` until `typescript-eslint` supports 7 (TS 7 breaks `npm install` with ERESOLVE). Never use `--force` / `--legacy-peer-deps`.

## Traps (each fails silently)

- Tool-call `arguments` is a JSON **string** that streams in pieces: join all pieces, then `JSON.parse` inside `try`.
- SSE chunks can cut a line in half: buffer until `\n` before parsing.
- The last streaming chunk can have `choices: []` (usage only): guard before reading `choices[0]`.

## Order of providers

1. Our own mock server (no key) → 2. Gemini (free tier, OpenAI-compatible endpoint) → 3. Sarvam and others, for comparison.

## Routing table

| When looking for                                       | Look into                                                                                                 |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| The ClinicDesk voice pipeline this feeds into          | `HinaJadav/EchoBot`: `docs/lessons/lesson-04-stt-llm-tts.md`, `projects/lesson4-stt-llm-tts/providers.ts` |
| Why OpenAI-compatible first, and the LLM layers        | `HinaJadav/EchoBot`: `docs/notes/llm-adapters-and-livekit.docx`                                           |
| Where I am, the level plan, what's next                | `docs/progress.md`                                                                                        |
| What each level does: input, output, which API and why | `docs/notes/reference-map.md`                                                                             |
| My machine setup (local paths, ports)                  | `CLAUDE.local.md` (gitignored)                                                                            |

## Keeping this file useful

- A mistake a rule would have prevented → propose the rule here.
- Had to explore to find something → propose a routing row.
- Only facts needed in every session belong here; the rest goes in `docs/`.
