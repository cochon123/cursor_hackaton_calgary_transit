# Calgary Transit — Open Data Sources

> License: [Open Government Licence – City of Calgary](https://data.calgary.ca/stories/s/Open-Calgary-Terms-of-Use/u45n-7awa). Attribution required for redistribution.

## Static GTFS (primary)

| Field | Value |
|-------|-------|
| Portal | https://data.calgary.ca/Transportation-Transit/Calgary-Transit-Scheduling-Data/npk7-z3bj |
| Download | https://data.calgary.ca/download/npk7-z3bj/application/zip |
| Transitland ID | `f-c3nf-calgarytransit` |
| Local copy | `data/raw/calgary-transit-gtfs.zip` → `data/raw/gtfs/` |

**Snapshot stats (June 2026 feed):**

| File | Rows |
|------|------|
| agency.txt | 1 |
| routes.txt | 415 |
| stops.txt | 6,174 |
| trips.txt | 109,749 |
| stop_times.txt | 3,680,720 |
| shapes.txt | 383,166 |
| calendar.txt | 32 |
| calendar_dates.txt | 30 |

Agency: Calgary Transit, timezone `America/Edmonton`.

## GTFS Realtime (GTFS-RT)

| Feed | URL | Local snapshot |
|------|-----|----------------|
| Vehicle positions | https://data.calgary.ca/download/am7c-qe3u/application/octet-stream | `data/raw/gtfs-rt-vehicle-positions.pb` |
| Trip updates | https://data.calgary.ca/download/gs4m-mdc2/application/octet-stream | `data/raw/gtfs-rt-trip-updates.pb` |
| Service alerts | https://data.calgary.ca/download/jhgn-ynqj/application/octet-stream | `data/raw/gtfs-rt-alerts.pb` |

Refresh cadence: ~30 seconds (vehicle positions).

## Supplementary datasets

| Dataset | API | Notes |
|---------|-----|-------|
| Routes & Stops | https://data.calgary.ca/resource/uxp9-udh5 | GeoJSON via Socrata; geometry often null in bulk export — prefer GTFS shapes |
| Ridership | https://data.calgary.ca/resource/iema-jbc4 | Monthly aggregates 2005–present; bus vs CTrain split |
| Real-time portal | https://data.calgary.ca/browse?category=Transportation+Transit | Additional layers |

## Ridership highlights (local: `data/raw/ridership.csv`)

- Monthly `bus_boarding_passengers`, `ctrain_boarding_passengers`, `ridership` totals
- Fare-type breakdowns (adult, youth, seniors, U-Pass, low-income passes)
- Useful for demand-weighted route scoring in redesign scenarios

## Integration notes for agents

1. **Prefer GTFS over Socrata GeoJSON** for geometry — shapes.txt is authoritative.
2. **GTFS-RT** is protobuf; decode with `gtfs-realtime-bindings` (Python) or store raw + poll.
3. **Export round-trip**: any scenario edits should emit valid GTFS + GeoJSON for human tools (Remix, QGIS, Conveyal).
