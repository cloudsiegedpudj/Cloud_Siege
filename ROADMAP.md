# CloudSiege roadmap and task list

The build follows the nine milestones from the brief. **M0 is done** (PR #1). Every later milestone is split into small tasks with an ID. To have a task built, reference its ID (for example "do M1.2").

Owners follow the brief's split: **A** works in `world/`, `red/`, `frontend/`; **B** works in `engine/`, `blue/`, `llm/`, `api/`. Either of you can swap tasks, and v0 can take any task on request.

## Milestones

| Milestone | Outcome | Status |
| --- | --- | --- |
| M0 Scaffold | repo layout, Python packages, Vite + React + TS frontend, README skeleton, `.gitignore` | done |
| M1 Simulation core | map JSON, world state, rules, all 7 tools + pass, tool tests | next |
| M2 Match engine | turn loop, log writer, scripted bots (passive / reactive / prepared), CLI | planned |
| M3 Scoring and report | `report.json` scoring, attack-path patterns, fix list, sample JSONs | planned |
| M4 FastAPI | endpoints over `runs/`, background runner, CORS, 404/422, TestClient tests | planned |
| M5 Replay UI | `types.ts`, API client, sample mode, Replay page, vitest tests | planned |
| M6 App pages | Setup, Report (React Flow attack path), History, NavBar | planned |
| M7 LLM agents | Ollama client, JSON validation, retry once, pass fallback, trace log | planned |
| M8 Wrap-up | final README, 10 matches, results summary | planned |

## Tasks

### M1 — Simulation core

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M1.1 | `core/models.py` + `core/interfaces.py`: Action, match, report and fix models; agent and LLM client interfaces | A + B | — |
| M1.2 | `world/map_hotel.json`, `world/state.py`, `world/rules.py`: the 5 resources in chain order, `logged` flags, state container, path-closed and win checks | A | M1.1 |
| M1.3 | `red/tools.py`: `scan`, `find_secrets`, `use_credentials`, `exploit_misconfig`, `pass` + tests for success / fail / blocked | A | M1.2 |
| M1.4 | `blue/tools.py`: `restrict_permissions`, `enable_mfa`, `read_logs` (one-turn delay, logged resources only), `pass` + tests | B | M1.2 |

### M2 — Match engine and scripted bots

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M2.1 | `red/scripted.py`: ScriptedRed walks the full chain (scan → find_secrets → use_credentials → exploit_misconfig → db-credentials → guest-db) | A | M1.3, M1.4 |
| M2.2 | `blue/scripted.py`: ScriptedBlue policies `passive`, `reactive`, `prepared` | B | M1.3, M1.4 |
| M2.3 | `engine/match.py` + `engine/log.py`: 3 Blue prep turns, alternating turns (Red first, 15 each), hard step cap, both win conditions, seeded randomness, `match.json` writer + tests | B | M2.1, M2.2 |
| M2.4 | `scripts/run_match.py` CLI (map, agents, policy, seed, turn limit) + tests: Red wins vs passive, Blue wins vs prepared | B | M2.3 |

### M3 — Scoring and report

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M3.1 | `engine/scoring.py` + `engine/report.py`: `first_detection_step`, `fixes_in_time` (0–3), `attack_path` tagged with the real-world breaches, `fix_list`, `report.json` + tests | B | M2.3 |
| M3.2 | Hand-written `samples/sample_match.json` + `samples/sample_report.json` for sample mode (Verizon 2017 → Uber/Toyota → Colonial Pipeline → Capital One) | A | M1.1 |

### M4 — FastAPI

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M4.1 | `api/main.py` + `api/runner.py`: maps, start match in background thread, history, status, match, report, stats; CORS for Vite; clear 404/422; `tests/test_api.py` with TestClient | B | M3.1 |

### M5 — Replay UI

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M5.1 | `frontend/src/types.ts` (mirrors the pydantic models), `frontend/src/api.ts`, sample-mode loader (`VITE_USE_SAMPLE`), router shell with default → `/history` | A | M1.1, M3.2 |
| M5.2 | Replay page: `ResourceCard` × 5 coloured by status, `LogTable`, `StepControls` (Back / Play-Pause / Next 1.2 s, slider), `WinBanner` on last step, status derivation helper + vitest tests | A | M5.1, M4.1 |

### M6 — Setup, Report and History pages

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M6.1 | `NavBar` + Setup page: map, turn limit, Red/Blue agent, Blue policy, read-only operator pills; post to API, poll `/status` every second, go to `/replay/:id` | A | M4.1, M5.1 |
| M6.2 | Report page: winner banner, three `StatTile`s, `AttackPath` graph with `reactflow` (add the dependency then), fix list | A | M5.1, M3.2 |
| M6.3 | History page: runs table (row opens replay) + Red vs Blue win bars from `/api/stats` | A | M5.1, M4.1 |

### M7 — Ollama LLM agents

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M7.1 | `llm/client.py` + `llm/prompts.py`: `LLMClient` + Ollama implementation, JSON-only reply `{tool, target, reason}`, pydantic validation, retry once then `pass`, temperature 0.2, trace to `llm_trace.jsonl` + tests | B | M2.3 |
| M7.2 | `red/llm_agent.py` + `blue/llm_agent.py`, wired into the engine config (`scripted` / `ollama`, model name, last 3 moves, what each side can see) | A + B | M7.1, M4.1 |

### M8 — Wrap-up

| ID | Task | Owner | Needs |
| --- | --- | --- | --- |
| M8.1 | Final README: Ollama install + model pull, CLI, backend, frontend, sample mode, Vercel note | A | M6.3, M7.2 |
| M8.2 | Run 10 matches and add the results summary to the README | A + B | M8.1 |

## Working rhythm

- Take one task at a time, on its own branch (`m1-2-world-state`), then open a PR into `main`. Keep `main` green.
- Checks before a PR: `pytest` from the repo root, and `npm run typecheck && npm test` in `frontend/` once a task touches the UI.
- Critical path: M1.1 → M1.2 → M1.3 / M1.4 → M2.1 / M2.2 → M2.3 → M2.4 → M3.1 → M4.1 → M5.1 → M5.2 → M6.x → M7.x → M8.x. M3.2 can be done right after M1.1.
- Vercel hosts only the static frontend (sample mode); the FastAPI backend and matches stay local.
