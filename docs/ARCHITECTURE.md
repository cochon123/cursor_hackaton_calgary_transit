# Architecture — Calgary Transit Agent Design Tool (v1)

## System overview

```
                    ┌──────────────────────────────────────────┐
                    │              AI Agent (Cursor/CLI)        │
                    │  ct route list | ct scenario apply | ...  │
                    └────────────────────┬─────────────────────┘
                                         │ HTTP / subprocess
                    ┌────────────────────▼─────────────────────┐
                    │           ct CLI (Typer/Click)            │
                    │  --json output | exit codes | --dry-run   │
                    └────────────────────┬─────────────────────┘
                                         │
         ┌───────────────────────────────┼───────────────────────────────┐
         │                               │                               │
         ▼                               ▼                               ▼
┌─────────────────┐            ┌─────────────────┐            ┌─────────────────┐
│  FastAPI Server │◀── WS ────▶│  Event Bus      │───────────▶│  Next.js Frontend│
│  /api/v1/*      │            │  (in-process)   │            │  MapLibre+deck.gl│
└────────┬────────┘            └─────────────────┘            └─────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         Data Layer                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ GTFS files   │  │ SQLite DB    │  │ GeoJSON cache│  │ GTFS-RT cache│ │
│  │ data/raw/gtfs│  │ data/ct.db   │  │ processed/   │  │ rt_cache/    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

## Monorepo layout

```
/
├── apps/
│   ├── api/          # FastAPI backend
│   ├── web/          # Next.js visualization dashboard
│   └── cli/          # `ct` command (calls api or embedded lib)
├── packages/
│   └── core/         # Shared GTFS logic, models, patches
├── data/
│   ├── raw/          # Downloaded Calgary datasets (gitignored large files)
│   └── processed/    # GeoJSON, SQLite, exports
├── reference/        # Docs, papers, tool comparisons
├── docs/             # Architecture, features
└── scripts/          # Data download & processing
```

## API design (REST v1)

Base URL: `http://localhost:8000/api/v1`

### Network (read)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/routes` | List routes (`?short_name=`, `?scenario=`) |
| GET | `/routes/{id}` | Route detail + stats |
| GET | `/routes/{id}/geometry` | GeoJSON LineString |
| GET | `/stops` | List stops (`?bbox=`, `?route=`) |
| GET | `/stops/{id}` | Stop detail |
| GET | `/network/summary` | Agency stats, route count, total km |

### Scenarios (write)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/scenarios` | List scenarios |
| POST | `/scenarios` | Create from baseline copy |
| GET | `/scenarios/{id}` | Scenario metadata |
| POST | `/scenarios/{id}/patches` | Apply JSON patch |
| GET | `/scenarios/{id}/diff` | GeoJSON diff vs baseline |
| DELETE | `/scenarios/{id}` | Remove scenario |

### Analysis

| Method | Path | Description |
|--------|------|-------------|
| GET | `/analyze/frequency` | Headway by route (`?route=`, `?hour=`) |
| GET | `/analyze/connectivity` | Transfer graph metrics |
| GET | `/analyze/coverage` | Stops per km² grid |
| GET | `/analyze/directness` | Route directness index |

### Live data

| Method | Path | Description |
|--------|------|-------------|
| GET | `/live/vehicles` | Decoded GTFS-RT positions |
| GET | `/live/alerts` | Active service alerts |

### Export

| Method | Path | Description |
|--------|------|-------------|
| POST | `/export/gtfs` | `{ "scenario": "id" }` → zip path |
| POST | `/export/geojson` | Full network GeoJSON bundle |
| GET | `/export/project` | project.json |

### WebSocket

`WS /ws/events`

Events:
```json
{ "type": "SCENARIO_UPDATED", "scenario_id": "...", "timestamp": "..." }
{ "type": "LAYER_REFRESH", "layers": ["routes", "vehicles"] }
{ "type": "EXPORT_READY", "path": "exports/scenario-a.gtfs.zip" }
```

## CLI design (`ct`)

```bash
ct init [--gtfs-path data/raw/gtfs]     # Build SQLite index
ct serve [--port 8000]                  # Start API + optional web proxy
ct route list [--json] [--scenario baseline]
ct route show 301 [--json] [--sync-ui]
ct scenario create "Weekend boost" [--json]
ct scenario apply --scenario X --patch patches/boost.json [--dry-run]
ct analyze frequency --route 1 [--json]
ct analyze connectivity [--json]
ct live vehicles [--json] [--watch]
ct export gtfs --scenario X -o exports/
ct export geojson --scenario X -o exports/
```

CLI implementation: thin wrapper over HTTP when server running; direct `packages/core` import when offline.

## Patch schema (scenario edits)

```json
{
  "patches": [
    {
      "op": "multiply_frequency",
      "route_short_name": "301",
      "factor": 1.5,
      "days": ["weekday"]
    },
    {
      "op": "remove_stop",
      "stop_id": "1234",
      "routes": ["301"]
    },
    {
      "op": "reroute",
      "route_short_name": "5",
      "shape_wkt": "LINESTRING(...)"
    }
  ]
}
```

## How terminal commands affect backend & frontend

| Phase | What happens |
|-------|--------------|
| **Pre-server** | `ct init` reads GTFS → writes `data/ct.db` + `processed/routes.geojson`. No frontend. |
| **Server start** | `ct serve` loads DB, starts FastAPI, frontend dev server proxies `/api`. |
| **Agent read** | CLI GET → JSON only. Frontend unchanged unless `--sync-ui`. |
| **Agent write** | CLI POST patch → SQLite transaction → WS broadcast → frontend refetches layers. |
| **Agent export** | Writes files to `exports/` → WS `EXPORT_READY` → UI shows download badge. |
| **Live polling** | Background task fetches GTFS-RT every 30s → cache → vehicle layer animates. |

### Sync mechanism

1. Agent: `ct route show 301 --sync-ui`
2. API sets `session.active_route = "301"` in DB
3. WS emits `VIEW_CHANGED { route: "301" }`
4. Frontend flies map to route bounds, highlights path

### Conflict handling

- Scenarios are isolated copies — agent edits never mutate baseline GTFS on disk
- Baseline GTFS in `data/raw/gtfs/` is read-only
- `ct scenario apply` is transactional; rollback on validation failure

## Tech stack

| Component | Choice |
|-----------|--------|
| Backend | Python 3.12, FastAPI, SQLAlchemy, pandas, partridge |
| CLI | Typer |
| DB | SQLite (WAL mode) |
| Frontend | Next.js 15, MapLibre GL, deck.gl, Tailwind |
| Realtime | WebSocket (FastAPI), GTFS-RT protobuf |
| Package mgr | uv or pip + npm workspaces |

## v1 scope boundaries

**In scope:**
- Load Calgary GTFS, list/show routes & stops
- Scenario create + frequency patch
- Route map visualization + live vehicles
- Export GTFS zip + GeoJSON
- CLI with JSON output

**Out of scope (v2):**
- Full isochrone/accessibility (R5/Ferrobus)
- OSM walk network
- Remix direct import plugin
- MCP server

## Deployment (demo)

```bash
# Terminal 1
cd apps/api && uvicorn main:app --reload --port 8000

# Terminal 2
cd apps/web && npm run dev

# Agent
ct init && ct serve  # or separate commands
```

Docker Compose wraps all three for hackathon demo.
