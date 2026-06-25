# Calgary Transit — Agent Design Tool

AI-agent-first platform for bus network design and analysis, built on Calgary Transit open data for the hackathon demo.

**Repository:** [github.com/PTchioTTG/cursor_hackaton_calgary_transit](https://github.com/PTchioTTG/cursor_hackaton_calgary_transit)

## Why this exists

Public transit is not abstract infrastructure — it is how people get to work, school, medical appointments, and each other. When a route runs every 30 minutes instead of 15, or skips a neighbourhood entirely, the cost is paid in missed shifts, longer cold waits, and fewer chances to participate in city life. The people who design these networks carry enormous responsibility, often with too little time and too many spreadsheets.

Most planning tools were built for humans clicking through menus. That made sense twenty years ago. Today, cities publish rich open data — GTFS schedules, real-time feeds, ridership — while AI agents can reason over that data, propose changes, and iterate in minutes. **This project exists to bridge that gap:** give agents a proper workshop for transit design, and give communities a faster path from “what if we tried this?” to something planners can actually evaluate.

We started with Calgary because the data is open, the network is real, and the stakes are local. A student in Marlborough waiting for a late bus, a shift worker in Forest Lawn trying to reach the hospital before visiting hours end, a planner testing whether one extra morning trip on Route 300 changes someone's whole week — this tool is for all of them. Not to replace human judgment, but to **amplify it**: explore more scenarios, see trade-offs on a map, and export results into Remix, QGIS, or Conveyal when it's time for serious review.

### How it can help the community

- **Transit planners and city staff** — prototype frequency changes, compare before/after on a live map, and export standard formats without rebuilding the network from scratch every time.
- **Advocacy groups and riders** — make invisible schedule gaps visible: where service thins out at night, which corridors wait the longest, what a proposed patch actually changes on the ground.
- **Researchers and students** — a reproducible, API-driven sandbox on real open data; agents and scripts can run the same analysis twice and get the same answer.
- **Developers building civic tech** — a reference architecture for agent-first tools: CLI + JSON API + optional dashboard, built on GTFS so other cities can fork the idea.

The goal is not a prettier map. It is **better conversations about equity, access, and service** — backed by data people can see, challenge, and improve together.

## What it does

| Layer | Role |
|-------|------|
| **`ct` CLI** | Primary interface for agents — list routes, run analysis, create/apply scenarios, export GeoJSON |
| **FastAPI backend** | REST API, schedule simulation, GTFS-RT decode, scenario patches, WebSocket UI sync |
| **Next.js dashboard** | MapLibre + deck.gl map with live controls, scheduled bus animation, and agent chat (mock v1) |

**Design philosophy:** agents operate; humans export. The web UI reflects CLI/API changes in real time when commands use `--sync-ui`. Export GeoJSON or GTFS anytime for Remix, QGIS, or Conveyal.

## Features (v1)

- **Scheduled bus animation** — weekday trips from GTFS move smoothly on the map (3 min schedule time per real second); hover a bus for route, headsign, and stop info
- **Layer controls** — toggle stops, live GTFS-RT vehicles, frequency heatmap, scenario diff overlay; play/pause and speed slider
- **Light / dark mode**
- **Scenario split view** — before/after map when a patch is applied via CLI or mock agent
- **Agent chat UI (mock)** — centered chat dock on load; submitting a prompt runs a scripted analysis flow with tool logs and result cards
- **CLI → UI sync** — `./ct … --sync-ui` pushes map updates over WebSocket

See [docs/FEATURES.md](docs/FEATURES.md) for the top demo narratives.

## Prerequisites

- Python 3.11+ (3.14 tested)
- Node.js 20+
- Calgary GTFS extracted under `data/raw/gtfs/` (run data download scripts or copy from [Open Calgary](https://data.calgary.ca/))

Large raw files (`*.zip`, `*.pb`, `gtfs/*.txt`) are gitignored — you need local GTFS before `make process`.

## Quick start

```bash
# From repo root — one-time setup
make init
make process          # routes/stops GeoJSON + schedule simulation bundle

# Terminal 1 — API (always use project venv, not system Python)
./serve
# or: make serve

# Terminal 2 — frontend
cd apps/web && npm install && npm run dev
```

Open **http://localhost:3000**. The API runs on **http://localhost:8000**.

Or run both in one terminal:

```bash
make dev
```

**`ModuleNotFoundError: No module named 'ct_api'`** — activate `.venv` first (`source .venv/bin/activate`) or use `./serve` / `make serve`.

**Next.js file watch limit / Turbopack panic** — use `npm run dev` (Webpack + polling), not `npm run dev:turbo`. The monorepo watcher ignores `data/` and `.venv/` to stay under inotify limits.

## CLI examples

Use `./ct` from the repo root (wrapper around the venv CLI):

```bash
./ct route list --json
./ct route show 300 --sync-ui --json

./ct analyze frequency --hour 7 --sync-ui --json
./ct live vehicles --sync-ui --json

./ct scenario create "Peak boost" --json
./ct scenario apply --scenario <id> --patch patches/sample-frequency-boost.json --sync-ui --json

./ct export geojson --scenario <id> -o exports/ --json
```

Add `--sync-ui` to any command that supports it so the dashboard updates live.

## UI demo script

With `./serve` running and the browser open on localhost:3000:

```bash
./scripts/demo-ui.sh
```

Steps through route highlight, live vehicles, frequency heatmap, scenario create/apply (split view), and export — 5 seconds between each step.

## Project layout

```
├── apps/
│   ├── api/          # FastAPI (ct_api.main:app)
│   ├── web/          # Next.js map dashboard
│   └── cli/          # `ct` Typer CLI
├── packages/core/    # Shared GTFS logic, schedule sim, patches
├── data/
│   ├── raw/          # Calgary downloads (large files gitignored)
│   └── processed/    # GeoJSON + schedule_bundle.json(.gz)
├── docs/             # Architecture, feature list
├── reference/        # Research, data sources, tool comparisons
├── patches/          # Sample scenario JSON patches
├── scripts/          # GTFS processing, demo-ui.sh
├── ct                # CLI wrapper
└── serve             # API wrapper
```

## Data

Catalog and source links: [data/DATA_CATALOG.json](data/DATA_CATALOG.json), [reference/calgary-data-sources.md](reference/calgary-data-sources.md).

`make process` runs `scripts/process_gtfs.py`, which builds:

- `data/processed/routes.geojson` / `stops.geojson`
- `data/processed/network_summary.json`
- `data/processed/schedule_bundle.json.gz` (for animated buses)

Scenarios are stored in `data/ct.db` (local, gitignored).

## Docs

- [Architecture & API](docs/ARCHITECTURE.md)
- [Top 3 demo features](docs/FEATURES.md)
- [Reference library](reference/README.md)

## License

Code: MIT. Calgary data: [Open Government Licence – City of Calgary](https://data.calgary.ca/stories/s/Open-Calgary-Terms-of-Use/u45n-7awa).
