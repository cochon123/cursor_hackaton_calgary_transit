#!/usr/bin/env bash
# Demo script — triggers UI updates via WebSocket (5s between steps).
# Prerequisites: ./serve running + http://localhost:3000 open in browser
set -euo pipefail
cd "$(dirname "$0")/.."

CT="./ct"
sleep_step() { echo ""; echo "⏳ waiting 5s..."; sleep 5; }

echo "=== Calgary Transit UI Demo (Route 300 = Airport BRT) ==="
echo "Open http://localhost:3000 — WS must show 'connected'"
sleep_step

echo "▶ Step 1: Highlight Route 300 + fly map"
$CT route show 300 --sync-ui --json | head -c 400
echo "..."
sleep_step

echo "▶ Step 2: Live vehicles layer"
$CT live vehicles --sync-ui --json | head -c 300
echo "..."
sleep_step

echo "▶ Step 3: Morning rush frequency heatmap (hour 7)"
$CT analyze frequency --hour 7 --sync-ui --json | head -c 300
echo "..."
sleep_step

echo "▶ Step 4: Create scenario"
SCENARIO_JSON=$($CT scenario create "Peak boost" --json)
SCENARIO_ID=$(echo "$SCENARIO_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('data',d)['id'])")
echo "   scenario id: $SCENARIO_ID"
sleep_step

echo "▶ Step 5: Apply frequency patch → split view"
$CT scenario apply --scenario "$SCENARIO_ID" --patch patches/sample-frequency-boost.json --json
sleep_step

echo "▶ Step 6: Evening peak on Route 300"
$CT analyze frequency --route 300 --hour 17 --sync-ui --json | head -c 300
echo "..."
sleep_step

echo "▶ Step 7: Late night city-wide heatmap"
$CT analyze frequency --hour 23 --sync-ui --json | head -c 300
echo "..."
sleep_step

echo "▶ Step 8: Export GeoJSON"
$CT export geojson --scenario "$SCENARIO_ID" -o exports/ --json

echo "✅ Demo complete"
