# Top 3 Visually Impressive Features (Demo)

Ranked for **wow factor in a live demo** while staying achievable in v1.

---

## 1. Live Transit Pulse Map

**What:** Real-time Calgary Transit buses rendered as animated arcs on a dark MapLibre basemap, pulsing by route color, with delay halos from GTFS-RT trip updates.

**Why it impresses:** Immediate motion on a city-scale map. Judges see the system is *alive*, not static shapes.

**Data:** GTFS-RT vehicle positions + trip updates (already downloaded).

**Tech:** deck.gl `TripsLayer` or `ScatterplotLayer` with bearing rotation; 30s poll loop.

**Agent command:**
```bash
ct live vehicles --watch --json
# → streams positions; frontend animates automatically via WebSocket
```

**Demo script:** Zoom to downtown Calgary → toggle "Live" → point out delayed routes glowing amber.

---

## 2. Scenario Before/After Split View

**What:** Side-by-side (or swipe) map comparing **baseline** vs **agent-proposed** network. Changed routes glow green; removed segments fade red; frequency changes show as line thickness.

**Why it impresses:** Directly shows the *value* of AI-driven redesign — instant visual diff without opening Remix.

**Data:** Scenario patches applied to GTFS copy; diff computed server-side.

**Tech:** Dual MapLibre views OR single map with deck.gl two-pass rendering; `ScenarioDiffLayer`.

**Agent command:**
```bash
ct scenario create "Peak frequency boost"
ct scenario apply --patch patches/route-301-boost.json --sync-ui
# Frontend opens split view automatically
```

**Demo script:** Agent proposes 50% frequency increase on Route 301 → split view shows thicker green line + stats panel "+12 trips/day".

---

## 3. Service Frequency Heatmap (24-hour city rhythm)

**What:** Animated hexagonal heatmap showing average headways across Calgary by hour-of-day. Scrub a time slider from 5am→midnight and watch coverage tighten/loosen.

**Why it impresses:** Reveals invisible schedule patterns — suburban dead zones at night, LRT feeder gaps — in one glance.

**Data:** Derived from stop_times.txt + calendar (no external data needed).

**Tech:** deck.gl `HexagonLayer` or `GridLayer`; pre-computed headway grid API.

**Agent command:**
```bash
ct analyze frequency --hour 7 --json
# Frontend receives grid; time slider replays cached hourly grids
```

**Demo script:** Slide to 7am rush → dense red downtown hexes → slide to 2am → sparse blue suburbs → agent proposes patch → heatmap shifts live.

---

## Honorable mentions (v2)

| Feature | Visual impact | Complexity |
|---------|---------------|------------|
| 45-min accessibility isochrones | ★★★★★ | High (needs OSM + R5/Ferrobus) |
| Ridership-weighted route ranking | ★★★★ | Medium |
| Transfer graph 3D force layout | ★★★★ | Medium |

## Demo flow (5 minutes)

1. **Pulse Map** (30s) — "Here's Calgary Transit right now"
2. **Frequency Heatmap** (90s) — "Here's where service is thin at off-peak"
3. **Agent patch via terminal** (60s) — live CLI output visible
4. **Split diff view** (90s) — before/after lands the narrative
5. **Export** (30s) — `ct export gtfs` → "Paste into Remix if you want to edit by hand"
