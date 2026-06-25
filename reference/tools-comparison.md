# Transit Network Analysis Tools — Comparison

For an **agent-first** bus network design tool, prioritize: programmatic API/CLI, GTFS-native I/O, scenario diffing, and standard export formats.

## Tier 1 — Best fit for our use case

### Conveyal R5 + Analysis
- **URL:** https://github.com/conveyal/r5 | https://docs.conveyal.com/
- **Strengths:** Accessibility isochrones, scenario patches on GTFS+OSM, industry standard for network redesign studies
- **Agent fit:** Java backend; expose via REST wrapper or pre-compute accessibility grids
- **Visual impact:** Heat-map accessibility comparisons (before/after)
- **Limitation:** Heavier deploy; commercial Analysis UI is separate

### AequilibraE (Python)
- **URL:** https://github.com/AequilibraE/aequilibrae
- **Strengths:** Full transportation modeling in Python; GTFS import; transit assignment; SQLite/SpatiaLite network
- **Agent fit:** Excellent — native Python, scriptable, QGIS plugin for human export
- **Use for:** Route-level demand assignment, skims, network editing API

### Ferrobus (Rust/Python)
- **URL:** https://github.com/chingiztob/ferrobus
- **Strengths:** RAPTOR routing, isochrones, travel-time matrices — orders of magnitude faster than OTP for many-to-many
- **Agent fit:** Python bindings; ideal for `ct analyze isochrone` CLI commands
- **Paper:** [RAPTOR: Round-Based Public Transit Routing](https://www.microsoft.com/en-us/research/wp-content/uploads/2012/01/raptor_alenex.pdf)

### GTFSwizard (R)
- **URL:** https://github.com/ipeaGIT/gtfswizard
- **Strengths:** GTFS editing, frequency analysis, visualization, validation
- **Agent fit:** R scripts callable from CLI; good for batch GTFS surgery
- **Use for:** Export validation, frequency maps

## Tier 2 — Routing & multimodal

| Tool | Role | Agent API |
|------|------|-----------|
| OpenTripPlanner 2 | Multimodal trip planning, GTFS graph | REST `/otp/routers/...` |
| NxTransit | GTFS + OSM NetworkX graphs | Python library |
| Transitland | Feed aggregation, API | REST API v2 |
| gtfstools | GTFS in SQLite, R | SQL + R functions |

## Tier 3 — Human-oriented (export targets)

| Tool | Role |
|------|------|
| Remix (Via) | Industry-standard bus network editor — **primary human export target** |
| QGIS + qaequilibrae | GIS editing with AequilibraE backend |
| Conveyal Analysis | Accessibility scenario comparison |

## Recommendation for v1 demo

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│  ct CLI     │────▶│  FastAPI     │────▶│  SQLite + GTFS  │
│  (agent)    │     │  backend     │     │  (partridge)    │
└─────────────┘     └──────────────┘     └─────────────────┘
       │                    │                      │
       │                    ▼                      ▼
       │             WebSocket bus           GeoJSON layers
       │                    │                      │
       └────────────────────┴──────────────────────┘
                            │
                     Next.js + MapLibre + deck.gl
```

**v1 compute:** pandas + partridge + shapely (no heavy Java/R5 yet).
**v2 compute:** ferrobus isochrones, optional R5 accessibility grids.
