"""City-wide frequency heatmap points for a given hour."""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from ct_core.patches import frequency_factor_for_route


def _departure_hour(departure_time: str) -> int:
    return int(str(departure_time).split(":")[0])


def frequency_heatmap(
    gtfs_dir: Path,
    hour: int,
    patches: list | None = None,
) -> dict:
    """Build point features at first-stop departures for the given hour."""
    stops = pd.read_csv(gtfs_dir / "stops.txt", dtype=str)
    stop_locs = stops.set_index("stop_id")[["stop_lat", "stop_lon"]]

    stop_times = pd.read_csv(
        gtfs_dir / "stop_times.txt",
        dtype=str,
        usecols=["trip_id", "stop_id", "departure_time", "stop_sequence"],
    )
    stop_times = stop_times[stop_times["stop_sequence"] == "1"]
    stop_times = stop_times[stop_times["departure_time"].map(_departure_hour) == hour]

    trips = pd.read_csv(gtfs_dir / "trips.txt", dtype=str, usecols=["trip_id", "route_id"])
    routes = pd.read_csv(gtfs_dir / "routes.txt", dtype=str, usecols=["route_id", "route_short_name"])

    merged = stop_times.merge(trips, on="trip_id").merge(routes, on="route_id")
    if merged.empty:
        return {"hour": hour, "features": [], "grid": []}

    grouped = (
        merged.groupby(["stop_id", "route_short_name"])
        .size()
        .reset_index(name="trip_count")
    )

    features = []
    grid = []
    for _, row in grouped.iterrows():
        stop_id = row["stop_id"]
        if stop_id not in stop_locs.index:
            continue
        lat = float(stop_locs.loc[stop_id, "stop_lat"])
        lon = float(stop_locs.loc[stop_id, "stop_lon"])
        trip_count = int(row["trip_count"])
        short_name = str(row["route_short_name"])
        factor = frequency_factor_for_route(patches or [], short_name)
        # More departures → lower headway (minutes between buses at this stop)
        headway = max(60 / max(trip_count, 1), 2)
        if factor and factor > 0:
            headway = headway / factor
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "headway": round(headway, 2),
                    "headway_minutes": round(headway, 2),
                    "trip_count": trip_count,
                    "route_short_name": short_name,
                },
            }
        )
        grid.append(
            {
                "lon": lon,
                "lat": lat,
                "headway": round(headway, 2),
                "weight": trip_count,
            }
        )

    return {"hour": hour, "features": features, "grid": grid, "point_count": len(features)}
