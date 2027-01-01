# CloudSiege roadmap and task list

The whole system is built here in this repository. Each task below is one build step: name its ID (for example **B3** or **F2**) and it gets implemented, tested and committed.

Status: **M0 done** — everything else is planned. UML and architecture diagrams: [docs/UML.md](docs/UML.md).

## Roadmap

| Phase | Milestone | What it delivers | Tasks |
| --- | --- | --- | --- |
| 0. Foundations | M0 | repo layout, Python packages, Vite + React + TS, README skeleton | done |
| 1. Simulated cloud | M1 | map JSON, world state, rules, Red and Blue tools with tests | B1 → B2 → B3, B4 |
| 2. Matches play out | M2 | turn loop, match log, scripted bots, CLI | B5 → B6 → B7 |
| 3. Scoring and report | M3 | `report.json`, breach patterns, fix list, sample JSONs | B8 → B9 |
| 4. API | M4 | FastAPI service over `runs/`, background runner, tests | B10 |
| 5. Frontend | M5, M6 | Replay, Setup, History, Report pages, attack-path graph | F1 → F2 … F6 |
| 6. AI players | M7 | Ollama client, JSON validation, retry, trace log, LLM agents | B11 → B12 |
| 7. Wrap-up | M8 | end-to-end QA, 10-match benchmark, final README | F7 → W2 → W1 |

## Backend tasks (Python)

| ID | Task | Files | Needs |
| --- | --- | --- | --- |
| B1 | Core models and interfaces | `core/models.py`, `core/interfaces.py`, `tests/test_models.py` | — |
| B2 | World: hotel map, state, rules (win and path-closed checks) | `world/map_hotel.json`, `world/state.py`, `world/rules.py`, `tests/test_world.py` | B1 |
| B3 | Red tools: `scan`, `find_secrets`, `use_credentials`, `exploit_misconfig`, `pass` | `red/tools.py`, `tests/test_red_tools.py` | B2 |
| B4 | Blue tools: `restrict_permissions`, `enable_mfa`, `read_logs` (one-turn delay), `pass` | `blue/tools.py`, `tests/test_blue_tools.py` | B2 |
| B5 | Scripted bots: ScriptedRed walks the chain; ScriptedBlue plays `passive` / `reactive` / `prepared` | `red/scripted.py`, `blue/scripted.py` | B3, B4 |
| B6 | Match engine and log writer: 3 prep turns, alternating turns, caps, win conditions, `match.json` | `engine/match.py`, `engine/log.py`, `tests/test_engine.py` | B5 |
| B7 | CLI runner and scripted outcome tests (Red beats passive, Blue beats prepared) | `scripts/run_match.py`, `tests/test_scripted.py` | B6 |
| B8 | Scoring and report: first detection, fixes in time, attack path patterns, fix list, `report.json` | `engine/scoring.py`, `engine/report.py`, `tests/test_report.py` | B6 |
| B9 | Hand-written sample match and report for the UI | `samples/sample_match.json`, `samples/sample_report.json` | B8 |
| B10 | FastAPI service: the 7 endpoints, CORS, background runner, 404/422, TestClient tests | `api/main.py`, `api/runner.py`, `tests/test_api.py` | B7, B8 |
| B11 | LLM client, prompts, JSON validation, retry once then `pass`, trace log | `llm/client.py`, `llm/prompts.py`, `tests/test_llm.py` | B6 |
| B12 | LLM agents wired into engine, CLI and API (`red_agent` / `blue_agent` = `ollama`) | `red/llm_agent.py`, `blue/llm_agent.py`, engine wiring, tests | B10, B11 |

## Frontend tasks (React + TypeScript)

| ID | Task | Files | Needs |
| --- | --- | --- | --- |
| F1 | Foundation: `types.ts` mirroring the models, API client, sample mode (`VITE_USE_SAMPLE`), router (`/history` default, `/setup`, `/replay/:id`, `/report/:id`), light and dark theme tokens | `frontend/src/types.ts`, `lib/api.ts`, `App.tsx`, `main.tsx`, `styles.css` | B9 |
| F2 | Replay page: 5 `ResourceCard`s, `LogTable`, `StepControls` (Back / Play-Pause / Next 1.2 s / slider), `WinBanner`, status derivation + vitest tests | `pages/ReplayPage.tsx`, `components/ResourceCard.tsx`, `LogTable.tsx`, `StepControls.tsx`, `WinBanner.tsx`, `lib/replay.ts`, tests | F1 |
| F3 | History page and `NavBar`: runs table (row opens replay) plus Red vs Blue win bars | `pages/HistoryPage.tsx`, `components/NavBar.tsx` | F1 |
| F4 | Setup page: map, turn limit, agents, policy, operator pills; POST, poll `/status` every second, open `/replay/:id` | `pages/SetupPage.tsx` | F1 |
| F5 | Report page: winner banner, three `StatTile`s, fix list | `pages/ReportPage.tsx`, `components/StatTile.tsx` | F1 |
| F6 | Attack-path graph with React Flow (`reactflow` dependency added here) | `components/AttackPath.tsx` | F5 |
| F7 | End-to-end browser QA in sample mode and against the live API; fix what breaks | fixes across pages, vitest | F2–F6, B10 |

## Wrap-up

| ID | Task | Files | Needs |
| --- | --- | --- | --- |
| W1 | Final README: setup, Ollama install and model pull, CLI, backend, frontend, sample mode, API table | `README.md` | F7, B12 |
| W2 | 10-match benchmark and results summary | `scripts/run_benchmark.py`, `docs/RESULTS.md` | B12 |

## Build order

B1 → B2 → B3 → B4 → B5 → B6 → B7 → B8 → B9 → B10 → F1 → F2 → F3 → F4 → F5 → F6 → B11 → B12 → F7 → W2 → W1

B3 and B4 are independent. The UI track (F1–F6) needs B9 and B10, so it can be built before the LLM agents (B11–B12). B11 only needs B6.

## Definition of done

- Every task ships with tests for what it adds; the full `pytest` run and `npm run typecheck && npm test` stay green.
- Tools cover success, fail and blocked cases. Engine covers turn order, caps and both win conditions. API covers every endpoint including 404 and 422. UI covers status derivation, LogTable rendering and StepControls bounds.
- Each task is one branch (`b3-red-tools`) and one PR into `main`.
