from pathlib import Path

import pandas as pd


class GTFSIndex:
    """Lightweight indexes for stop↔route queries."""

    def __init__(self, gtfs_dir: Path):
        trips = pd.read_csv(gtfs_dir / "trips.txt", dtype=str, usecols=["route_id", "trip_id"])
        routes = pd.read_csv(gtfs_dir / "routes.txt", dtype=str, usecols=["route_id", "route_short_name"])
        stop_times = pd.read_csv(
            gtfs_dir / "stop_times.txt",
            dtype=str,
            usecols=["trip_id", "stop_id"],
        )
        merged = stop_times.merge(trips, on="trip_id").merge(routes, on="route_id")
        self._stops_by_route: dict[str, set[str]] = {}
        for short_name, group in merged.groupby("route_short_name"):
            self._stops_by_route[str(short_name)] = set(group["stop_id"].unique())

    def stop_ids_for_route(self, route_short_name: str) -> set[str]:
        return self._stops_by_route.get(str(route_short_name), set())
