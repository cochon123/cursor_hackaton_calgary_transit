# Visualization Stack — Demo-Grade Maps

## Recommended libraries

| Layer | Library | Why |
|-------|---------|-----|
| Base map | MapLibre GL JS | Open, vector tiles, no API key for demo |
| Data layers | deck.gl | GPU-accelerated paths, hex bins, arcs |
| Charts | Recharts / visx | Frequency histograms, before/after bars |
| Animation | GSAP or deck.gl TripsLayer | Live vehicle movement |

## Tile sources (Calgary)

- **OpenStreetMap** via MapTiler or Protomaps (free tier)
- **Calgary Open Data** basemap optional

## Layer types for v1

1. `RouteLayer` — deck.gl PathLayer from GTFS shapes (color by route)
2. `StopLayer` — ScatterplotLayer, size by boardings (when ridership joined)
3. `VehicleLayer` — TripsLayer with GTFS-RT positions
4. `FrequencyHeatmap` — HexagonLayer or GridLayer from headway analysis
5. `ScenarioDiffLayer` — two PathLayers, dashed vs solid for changed routes

## Color palette (Calgary Transit inspired)

- Primary red: `#C8102E`
- Route colors from GTFS `route_color` when present, else hash by route_id
- Scenario overlay: baseline `#64748b`, proposed `#22c55e`, removed `#ef4444`

## Performance notes

- Simplify shapes for zoom < 12 (Douglas-Peucker via turf.js)
- Vector tile pre-generation for 400+ routes (v2)
- GTFS shapes.txt is 16MB — serve pre-processed GeoJSON from API
