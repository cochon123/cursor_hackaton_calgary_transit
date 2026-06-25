# Agent-First Design Patterns

This tool is **primarily operated by AI agents** (terminal + API), not humans clicking UI. Humans export to Remix/QGIS when needed.

## Principles

1. **CLI is the source of truth** — every action available via `ct <command>`
2. **Structured I/O** — JSON stdout, stable schemas, exit codes
3. **Idempotent commands** — safe to retry; use `--dry-run`
4. **Event stream** — WebSocket broadcasts state changes to frontend
5. **Export everything** — GTFS zip, GeoJSON, project JSON at any time
6. **No hidden state** — all edits in SQLite + filesystem, not browser memory

## CLI → Backend → Frontend flow

```
Agent runs:  ct route list --json
                    │
                    ▼
              FastAPI handler
                    │
                    ▼
              Query SQLite/GTFS
                    │
                    ▼
              JSON response → agent parses

Agent runs:  ct scenario apply --patch patches/freq-boost.json
                    │
                    ▼
              Apply patch to scenario DB
                    │
                    ▼
              Emit WebSocket event: SCENARIO_UPDATED
                    │
                    ▼
              Frontend map re-fetches /api/layers/routes?scenario=active
```

## Terminal command effects

| CLI Command | Backend | Frontend |
|-------------|---------|----------|
| `ct init` | Load GTFS → SQLite, build indexes | Shows baseline network |
| `ct route list` | Read-only query | No change |
| `ct route show 301` | Read-only + GeoJSON | Highlights route if `--sync-ui` |
| `ct scenario create X` | New scenario row + GTFS copy | New tab in scenario switcher |
| `ct scenario apply --patch` | Mutate scenario tables | Map layers refresh via WS |
| `ct analyze frequency --route 1` | Compute headways | Optional heatmap layer |
| `ct analyze connectivity` | Graph metrics | Stats panel update |
| `ct export gtfs --scenario X` | Write zip to disk | Download link in UI |
| `ct export geojson` | Write GeoJSON files | Layer download |
| `ct live vehicles` | Poll GTFS-RT, cache positions | Animated vehicle layer |
| `ct serve` | Start FastAPI + WS | Frontend connects |

## `--sync-ui` flag

When agent passes `--sync-ui`, backend sets `active_view` in Redis/SQLite so the human dashboard mirrors what the agent is working on. Default off — agents usually don't need UI.

## Error contract

```json
{
  "ok": false,
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "No route with short_name '999'",
    "hint": "Run ct route list --json to see available routes"
  }
}
```

Exit codes: 0=success, 1=user error, 2=system error.

## MCP integration (v2)

Expose tools via MCP server:
- `list_routes`, `get_route_geometry`, `create_scenario`, `apply_patch`, `export_gtfs`, `compute_metrics`

Each MCP tool wraps the same FastAPI endpoints as CLI.
