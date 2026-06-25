# Calgary Transit API (v1)

FastAPI backend for the Agent Design Tool.

## Prerequisites

- Python 3.11+
- Processed GeoJSON (from repo root):

```bash
python3 scripts/process_gtfs.py
```

## Install

From this directory (use a virtualenv on Debian/Ubuntu):

```bash
python3 -m venv ../../.venv
source ../../.venv/bin/activate
pip install -e ../../packages/core
pip install -e .
```

Or with uv:

```bash
uv pip install -e ../../packages/core -e .
```

## Run

```bash
uvicorn ct_api.main:app --reload --port 8000
```

Base URL: `http://localhost:8000/api/v1`

WebSocket events: `ws://localhost:8000/ws/events`

Health check: `http://localhost:8000/health`

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/routes` | List routes (`?short_name=`, `?scenario=`) |
| GET | `/routes/{id}` | Route detail |
| GET | `/routes/{id}/geometry` | GeoJSON LineString |
| GET | `/stops` | List stops (`?bbox=`, `?route=`) |
| GET | `/stops/{id}` | Stop detail |
| GET | `/network/summary` | Network stats |
| GET | `/scenarios` | List scenarios |
| POST | `/scenarios` | Create scenario |
| GET | `/scenarios/{id}` | Scenario metadata |
| POST | `/scenarios/{id}/patches` | Apply JSON patches |
| DELETE | `/scenarios/{id}` | Delete scenario |
| GET | `/analyze/frequency` | Headway analysis (`?route=`, `?hour=`, `?scenario=`) |
| GET | `/live/vehicles` | GTFS-RT vehicle positions |
| POST | `/export/geojson` | Export network GeoJSON bundle |

## Example

```bash
curl http://localhost:8000/api/v1/routes?short_name=301
curl http://localhost:8000/api/v1/network/summary
curl -X POST http://localhost:8000/api/v1/scenarios -H 'Content-Type: application/json' -d '{"name":"Weekend boost"}'
curl -X POST http://localhost:8000/api/v1/scenarios/<id>/patches \
  -H 'Content-Type: application/json' \
  -d '{"patches":[{"op":"multiply_frequency","route_short_name":"301","factor":1.5,"days":["weekday"]}]}'
```

CORS is enabled for `http://localhost:3000`.
