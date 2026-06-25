# GTFS / GTFS-RT / GTFS-Flex — Agent Essentials

## Core GTFS files (Calgary snapshot)

```
agency.txt          → 1 agency
routes.txt          → route metadata (short_name, type=3 bus)
stops.txt           → stop_id, lat/lon, name
trips.txt           → trip ↔ route ↔ shape ↔ service
stop_times.txt      → schedule (largest file)
shapes.txt          → polyline geometry (shape_pt_lat/lon/seq)
calendar*.txt       → service days
```

## Agent operations on GTFS

| Operation | Files touched | Export |
|-----------|---------------|--------|
| Add route | routes, trips, stop_times, shapes?, calendar | GTFS zip |
| Change frequency | trips, stop_times, calendar | GTFS zip |
| Reroute | shapes, stop_times, trips | GTFS zip + GeoJSON |
| Remove stop | stop_times, optionally stops | GTFS zip |
| Scenario fork | Copy entire feed dir | `scenarios/{id}/gtfs/` |

## GTFS-RT message types

1. **VehiclePositions** — lat/lon, bearing, trip_id, timestamp
2. **TripUpdates** — delay, skipped stops
3. **ServiceAlerts** — detours, cancellations

Python decode:
```python
from google.transit import gtfs_realtime_pb2
feed = gtfs_realtime_pb2.FeedMessage()
feed.ParseFromString(open("gtfs-rt-vehicle-positions.pb", "rb").read())
```

## GTFS-Flex (v2)

Extends schedule for demand-responsive service:
- `locations.geojson` — service zones
- `booking_rules.txt` — advance booking windows
- Extended `stop_times` pickup/dropoff windows

Adopted March 2024: https://mobilitydata.org/gtfs-flex-adopted

## Validation

Use **gtfs-validator** (MobilityData) before export:
- https://github.com/MobilityData/gtfs-validator

Agents should run validation on every `ct export gtfs` command.

## Project JSON schema (our extension)

Alongside GTFS, store agent edits in `project.json`:

```json
{
  "version": "1.0",
  "agency": "Calgary Transit",
  "base_gtfs": "data/raw/gtfs",
  "scenarios": [{
    "id": "scenario-a",
    "name": "Frequency boost Route 1",
    "patches": [{"op": "multiply_frequency", "route_short_name": "1", "factor": 1.5}],
    "created_at": "2026-06-24T00:00:00Z"
  }],
  "active_scenario": "baseline"
}
```

Human tools can ignore `project.json` and import the GTFS zip directly.
