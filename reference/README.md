# Reference Library — Agent-First Transit Network Design

Curated documentation, tools, papers, and data sources for building an AI-agent-oriented bus network design platform (Calgary Transit demo).

## Contents

| File | Description |
|------|-------------|
| [calgary-data-sources.md](./calgary-data-sources.md) | Open Calgary datasets, URLs, licenses, refresh cadence |
| [tools-comparison.md](./tools-comparison.md) | Analytical engines & editors (R5, OTP, AequilibraE, etc.) |
| [academic-papers.md](./academic-papers.md) | Key research on transit network design & GTFS analysis |
| [gtfs-spec-notes.md](./gtfs-spec-notes.md) | GTFS/GTFS-RT/GTFS-Flex essentials for agents |
| [agent-first-design-patterns.md](./agent-first-design-patterns.md) | CLI-first, exportable, machine-readable API patterns |
| [visualization-stack.md](./visualization-stack.md) | Map/rendering libraries for impressive demos |

## Recommended Stack (v1)

**Analysis engine:** Python + `partridge`/`gtfs-kit` for GTFS queries, `networkx` for graph metrics, optional `ferrobus` for isochrones (v2).

**Agent interface:** `ct` CLI → REST API → WebSocket events → frontend sync.

**Visualization:** MapLibre GL + deck.gl layers (routes, heatmaps, isochrones, live vehicles).

**Export:** Standard GTFS zip, GeoJSON, and project JSON for import into Remix/Conveyal/QGIS.
