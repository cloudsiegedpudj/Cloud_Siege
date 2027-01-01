# CloudSiege

An autonomous Red vs Blue cloud security simulation. Whereby Red AI agents attempt to breach a vulnerable hotel booking architecture, while Blue AI agents detect and contain it. Features turn-based execution, MITRE ATT&CK mapping and an interactive killcam dashboard.

Two teams play across a simulated AWS "cloud" for a hotel booking platform:

- **Red** tries to walk a breach chain from a public S3 bucket to the guest database.
  Operators: IQ (`find_secrets`), Thermite (`exploit_misconfig`), Dokkaebi (`use_credentials`)
- **Blue** defends the chain with permissions restrictions, MFA and log reading.
  Operators: Rook (`restrict_permissions`), Kaid (`enable_mfa`), Valkyrie (`read_logs`)

Everything is free and local: the "cloud" is a Python state object (no real AWS calls, no network scanning, no exploit code), and the optional LLM players run through [Ollama](https://ollama.com).

The build plan and the task breakdown for both team members live in [ROADMAP.md](ROADMAP.md).

## Milestones

- [x] M0 — Scaffold: repo layout, Python packages, Vite + React + TS frontend
- [ ] M1 — World state, map JSON, rules, Red/Blue tools
- [ ] M2 — Engine, match log, scripted bots, CLI
- [ ] M3 — Scoring and report generation
- [ ] M4 — FastAPI endpoints plus tests
- [ ] M5 — React: types, API client, sample mode, Replay page
- [ ] M6 — React: Setup, Report and History pages
- [ ] M7 — Ollama LLM agents with validation and trace logging
- [ ] M8 — README and 10-match results summary

## Repository layout

| Path | Contents |
| --- | --- |
| `core/` | Shared pydantic models (`models.py`) and interfaces (`interfaces.py`) |
| `world/` | World state, rules and map JSON (`map_hotel.json`) |
| `red/` | Red tools, scripted bot and Ollama agent |
| `blue/` | Blue tools, scripted bot and Ollama agent |
| `engine/` | Match loop, log writer, scoring and report generation |
| `llm/` | Ollama client and prompt helpers |
| `api/` | FastAPI app, routes and match runner |
| `frontend/` | Vite + React + TypeScript UI |
| `samples/` | Hand-written sample match and report for sample mode |
| `runs/` | Match output (`match.json`, `report.json`, `llm_trace.jsonl`) — git-ignored |
| `scripts/` | CLI entry points (`run_match.py`) |
| `tests/` | pytest suite |

## Setup

You need Python 3.11+ and Node 20.19+ (or 22.12+), as required by Vite 8. Everything runs locally; no accounts or API keys are needed.

### Backend

```bash
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pytest
```

### Frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build
npm test
```

## Running a match (CLI)

_Coming in M2._

## Backend API

_Coming in M4._ It will run with:

```bash
uvicorn api.main:app --reload
```

The Vite dev server proxies `/api` to `http://localhost:8000`.

## Sample mode

_Coming in M5._ Set `VITE_USE_SAMPLE=true` (see `frontend/.env.example`) to load `samples/` instead of calling the API.

## Ollama (LLM agents)

_Coming in M7._

## Deployment (optional)

The whole project runs locally, and no part of it requires a hosting provider. Only the frontend is a static site (`npm run build` → `frontend/dist/`), so it can optionally be published to Vercel: the root `vercel.json` builds `frontend/` and rewrites routes to `index.html` for the React router. The FastAPI backend is not deployed there, so a hosted frontend either runs in sample mode or calls a backend URL configured by the owner.
