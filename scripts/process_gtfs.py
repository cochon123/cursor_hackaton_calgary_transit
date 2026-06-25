#!/usr/bin/env python3
"""Process Calgary GTFS into lightweight GeoJSON for the API."""

import json
import math
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
GTFS_DIR = ROOT / "data" / "raw" / "gtfs"
OUT_DIR = ROOT / "data" / "processed"


def _clean(value) -> str:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return ""
    text = str(value).strip()
    return "" if text.lower() == "nan" else text


def shapes_to_geojson() -> dict:
    shapes = pd.read_csv(GTFS_DIR / "shapes.txt")
    routes = pd.read_csv(GTFS_DIR / "routes.txt")
    trips = pd.read_csv(GTFS_DIR / "trips.txt", usecols=["route_id", "shape_id"])

    route_shapes = trips.drop_duplicates("route_id").merge(routes, on="route_id")

    features = []
    for _, row in route_shapes.iterrows():
        shape_id = row["shape_id"]
        pts = shapes[shapes["shape_id"] == shape_id].sort_values("shape_pt_sequence")
        if pts.empty:
            continue
        coords = [[r.shape_pt_lon, r.shape_pt_lat] for r in pts.itertuples()]
        features.append({
            "type": "Feature",
            "properties": {
                "route_id": row["route_id"],
                "route_short_name": _clean(row.get("route_short_name", "")),
                "route_long_name": _clean(row.get("route_long_name", "")),
                "route_color": _clean(row.get("route_color", "")),
            },
            "geometry": {"type": "LineString", "coordinates": coords},
        })

    return {"type": "FeatureCollection", "features": features}


def stops_to_geojson() -> dict:
    stops = pd.read_csv(GTFS_DIR / "stops.txt")
    features = []
    for _, row in stops.iterrows():
        if pd.isna(row.get("stop_lat")) or pd.isna(row.get("stop_lon")):
            continue
        features.append({
            "type": "Feature",
            "properties": {
                "stop_id": row["stop_id"],
                "stop_name": row.get("stop_name", ""),
                "stop_code": row.get("stop_code", ""),
            },
            "geometry": {
                "type": "Point",
                "coordinates": [float(row["stop_lon"]), float(row["stop_lat"])],
            },
        })
    return {"type": "FeatureCollection", "features": features}


def network_summary() -> dict:
    routes = pd.read_csv(GTFS_DIR / "routes.txt")
    stops = pd.read_csv(GTFS_DIR / "stops.txt")
    trips = pd.read_csv(GTFS_DIR / "trips.txt")
    return {
        "route_count": len(routes),
        "unique_route_names": routes["route_short_name"].nunique(),
        "stop_count": len(stops),
        "trip_count": len(trips),
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Processing routes GeoJSON...")
    routes_geo = shapes_to_geojson()
    routes_path = OUT_DIR / "routes.geojson"
    routes_path.write_text(json.dumps(routes_geo))
    print(f"  → {len(routes_geo['features'])} route shapes → {routes_path}")

    print("Processing stops GeoJSON...")
    stops_geo = stops_to_geojson()
    stops_path = OUT_DIR / "stops.geojson"
    stops_path.write_text(json.dumps(stops_geo))
    print(f"  → {len(stops_geo['features'])} stops → {stops_path}")

    summary = network_summary()
    summary_path = OUT_DIR / "network_summary.json"
    summary_path.write_text(json.dumps(summary, indent=2))
    print(f"  → summary → {summary_path}")

    print("Building schedule simulation bundle (weekday GTFS trips)…")
    from ct_core.schedule_sim import write_schedule_bundle, SCHEDULE_BUNDLE_GZ_PATH

    write_schedule_bundle()
    gz_mb = SCHEDULE_BUNDLE_GZ_PATH.stat().st_size / (1024 * 1024)
    print(f"  → schedule bundle gzip ({gz_mb:.1f} MB)")


if __name__ == "__main__":
    main()
