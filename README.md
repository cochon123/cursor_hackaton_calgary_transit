# Calgary Transit — Agent Design Tool

AI-agent-first platform for bus network design and analysis. Built on Calgary Transit open data for the hackathon demo.

## Quick start

```bash
# One-time setup (from repo root)
make init
make process

# Start API — always use project venv (NOT bare `uvicorn` from system Python)
./serve
# or: make serve
# or: source .venv/bin/activate && uvicorn ct_api.main:app --reload --port 8000
```

**If you see `ModuleNotFoundError: No module named 'ct_api'`:** you're using system Python. Activate `.venv` first (`source .venv/bin/activate`) or run `make serve`.

```bash
# Frontend
cd apps/web && npm install && npm run dev
```

## Data

All Calgary datasets are in `data/raw/`. See [data/DATA_CATALOG.json](data/DATA_CATALOG.json) and [reference/calgary-data-sources.md](reference/calgary-data-sources.md).

## Docs

- [Architecture & API](docs/ARCHITECTURE.md)
- [Top 3 demo features](docs/FEATURES.md)
- [Reference library](reference/README.md)

## Design philosophy

**Agents operate; humans export.** The CLI (`ct`) and JSON API are primary interfaces. The web dashboard syncs via WebSocket when agents use `--sync-ui`. Export GTFS/GeoJSON anytime for Remix, QGIS, or Conveyal.

## License

Code: MIT. Calgary data: [Open Government Licence – City of Calgary](https://data.calgary.ca/stories/s/Open-Calgary-Terms-of-Use/u45n-7awa).
