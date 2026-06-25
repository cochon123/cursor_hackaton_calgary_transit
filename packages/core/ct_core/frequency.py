from pathlib import Path

import pandas as pd

from ct_core.patches import frequency_factor_for_route


def _route_ids_for_short_name(gtfs_dir: Path, short_name: str) -> list[str]:
    routes = pd.read_csv(gtfs_dir / "routes.txt", dtype=str)
    return routes.loc[routes["route_short_name"] == str(short_name), "route_id"].tolist()


def analyze_frequency(
    gtfs_dir: Path,
    route_short_name: str,
    hour: int | None = None,
    patches: list | None = None,
) -> dict:
    """Compute average headway (minutes) for a route from first-stop departures."""
    route_ids = _route_ids_for_short_name(gtfs_dir, route_short_name)
    if not route_ids:
        return {"route": route_short_name, "error": "route not found", "headways": []}

    trips = pd.read_csv(gtfs_dir / "trips.txt", dtype=str, usecols=["route_id", "trip_id"])
    trips = trips[trips["route_id"].isin(route_ids)]
    if trips.empty:
        return {"route": route_short_name, "headways": [], "avg_headway_min": None}

    trip_ids = set(trips["trip_id"])
    stop_times = pd.read_csv(
        gtfs_dir / "stop_times.txt",
        dtype=str,
        usecols=["trip_id", "departure_time", "stop_sequence"],
    )
    stop_times = stop_times[stop_times["trip_id"].isin(trip_ids)]
    first = stop_times[stop_times["stop_sequence"] == "1"].copy()
    if first.empty:
        first = stop_times.sort_values("stop_sequence").groupby("trip_id").first().reset_index()

    def to_seconds(t: str) -> int:
        parts = str(t).split(":")
        h, m, s = int(parts[0]), int(parts[1]), int(parts[2])
        return h * 3600 + m * 60 + s

    first["dep_sec"] = first["departure_time"].map(to_seconds)
    if hour is not None:
        first = first[(first["dep_sec"] >= hour * 3600) & (first["dep_sec"] < (hour + 1) * 3600)]

    dep_times = sorted(first["dep_sec"].unique())
    if len(dep_times) < 2:
        factor = frequency_factor_for_route(patches or [], route_short_name)
        return {
            "route": route_short_name,
            "hour": hour,
            "trip_count": len(dep_times),
            "avg_headway_min": None,
            "frequency_factor": factor,
            "headways": [],
        }

    gaps = [(dep_times[i + 1] - dep_times[i]) / 60 for i in range(len(dep_times) - 1)]
    avg = sum(gaps) / len(gaps)
    factor = frequency_factor_for_route(patches or [], route_short_name)
    adjusted = avg / factor if factor else avg

    return {
        "route": route_short_name,
        "hour": hour,
        "trip_count": len(dep_times),
        "avg_headway_min": round(avg, 2),
        "adjusted_headway_min": round(adjusted, 2),
        "frequency_factor": factor,
        "headways": [round(g, 2) for g in gaps[:50]],
    }
