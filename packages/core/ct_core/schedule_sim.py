"""Build compact schedule simulation bundle from Calgary Transit GTFS."""

from __future__ import annotations

import gzip
import json
import math
from pathlib import Path

import pandas as pd

from ct_core.config import GTFS_DIR, PROCESSED_DIR

SCHEDULE_BUNDLE_PATH = PROCESSED_DIR / "schedule_bundle.json"
SCHEDULE_BUNDLE_GZ_PATH = PROCESSED_DIR / "schedule_bundle.json.gz"

# Minimum spacing between simplified shape vertices (~20 m)
SHAPE_MIN_STEP_M = 20.0


def _haversine_m(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    r = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlon / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def _gtfs_time_to_seconds(value: str) -> int:
    parts = str(value).strip().split(":")
    h, m, s = int(parts[0]), int(parts[1]), int(parts[2])
    return h * 3600 + m * 60 + s


def _clean(value) -> str:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    text = str(value).strip()
    return "" if text.lower() == "nan" else text


def _weekday_service_ids(gtfs_dir: Path) -> set[str]:
    cal = pd.read_csv(gtfs_dir / "calendar.txt", dtype=str)
    mask = (
        (cal["monday"].astype(int) == 1)
        | (cal["tuesday"].astype(int) == 1)
        | (cal["wednesday"].astype(int) == 1)
        | (cal["thursday"].astype(int) == 1)
        | (cal["friday"].astype(int) == 1)
    )
    return set(cal.loc[mask, "service_id"])


def _simplify_shape(points: list[tuple[float, float, float]]) -> list[list[float]]:
    if len(points) <= 2:
        return [[p[0], p[1], p[2]] for p in points]

    out: list[list[float]] = [[points[0][0], points[0][1], points[0][2]]]
    acc = 0.0
    for i in range(1, len(points)):
        lon, lat, dist = points[i]
        prev_lon, prev_lat, _ = points[i - 1]
        acc += _haversine_m(prev_lon, prev_lat, lon, lat)
        if acc >= SHAPE_MIN_STEP_M or i == len(points) - 1:
            out.append([lon, lat, dist])
            acc = 0.0

    if len(out) < 2:
        last = points[-1]
        out.append([last[0], last[1], last[2]])
    return out


def build_schedule_bundle(
    gtfs_dir: Path = GTFS_DIR,
    *,
    weekday_only: bool = True,
) -> dict:
    shapes = pd.read_csv(
        gtfs_dir / "shapes.txt",
        dtype={"shape_id": str},
        usecols=["shape_id", "shape_pt_lon", "shape_pt_lat", "shape_pt_sequence", "shape_dist_traveled"],
    )
    trips = pd.read_csv(
        gtfs_dir / "trips.txt",
        dtype=str,
        usecols=["route_id", "trip_id", "trip_headsign", "shape_id", "service_id"],
    )
    routes = pd.read_csv(
        gtfs_dir / "routes.txt",
        dtype=str,
        usecols=["route_id", "route_short_name", "route_long_name", "route_color"],
    )
    stop_times = pd.read_csv(
        gtfs_dir / "stop_times.txt",
        dtype={"trip_id": str, "stop_id": str},
        usecols=[
            "trip_id",
            "departure_time",
            "stop_id",
            "stop_sequence",
            "shape_dist_traveled",
            "timepoint",
        ],
    )
    stops = pd.read_csv(
        gtfs_dir / "stops.txt",
        dtype={"stop_id": str},
        usecols=["stop_id", "stop_name"],
    )

    if weekday_only:
        weekday_services = _weekday_service_ids(gtfs_dir)
        trips = trips[trips["service_id"].isin(weekday_services)]

    raw_shapes: dict[str, list[tuple[float, float, float]]] = {}
    for shape_id, group in shapes.groupby("shape_id", sort=False):
        ordered = group.sort_values("shape_pt_sequence")
        raw_shapes[shape_id] = [
            (float(row.shape_pt_lon), float(row.shape_pt_lat), float(row.shape_dist_traveled))
            for row in ordered.itertuples(index=False)
        ]

    shape_ids = sorted(raw_shapes.keys())
    shape_index = {sid: i for i, sid in enumerate(shape_ids)}
    shape_points = [_simplify_shape(raw_shapes[sid]) for sid in shape_ids]

    route_rows = routes.to_dict("records")
    route_index = {row["route_id"]: i for i, row in enumerate(route_rows)}
    route_table = [
        {
            "route_id": row["route_id"],
            "route_short": _clean(row.get("route_short_name", "")),
            "route_long": _clean(row.get("route_long_name", "")),
            "route_color": _clean(row.get("route_color", "")),
        }
        for row in route_rows
    ]

    stop_names = stops.set_index("stop_id")["stop_name"].to_dict()

    stop_times = stop_times[stop_times["trip_id"].isin(trips["trip_id"])]
    stop_times = stop_times[stop_times["timepoint"].astype(int) == 1]
    stop_times = stop_times.sort_values(["trip_id", "stop_sequence"])
    stop_times["dep_sec"] = stop_times["departure_time"].map(_gtfs_time_to_seconds)

    trips_out: list[dict] = []
    for trip_id, group in stop_times.groupby("trip_id", sort=False):
        trip_row = trips[trips["trip_id"] == trip_id]
        if trip_row.empty:
            continue
        trip_info = trip_row.iloc[0]
        shape_id = _clean(trip_info.get("shape_id", ""))
        if not shape_id or shape_id not in shape_index:
            continue

        route_id = _clean(trip_info.get("route_id", ""))
        route_idx = route_index.get(route_id)
        if route_idx is None:
            continue

        wps: list[list[int]] = []
        stop_labels: list[list] = []
        for row in group.itertuples(index=False):
            dep_sec = int(row.dep_sec)
            dist = float(row.shape_dist_traveled)
            if pd.isna(dist):
                continue
            wps.append([dep_sec, int(round(dist * 1000))])
            stop_name = _clean(stop_names.get(row.stop_id, ""))
            if stop_name:
                stop_labels.append([dep_sec, stop_name])

        if len(wps) < 2:
            continue

        start = wps[0][0]
        end = wps[-1][0]
        if end <= start:
            continue

        trips_out.append(
            {
                "id": trip_id,
                "route_idx": route_idx,
                "shape_idx": shape_index[shape_id],
                "headsign": _clean(trip_info.get("trip_headsign", "")),
                "start": start,
                "end": end,
                "wps": wps,
                "stops": stop_labels,
            }
        )

    return {
        "version": 2,
        "timezone": "America/Edmonton",
        "routes": route_table,
        "shape_ids": shape_ids,
        "shapes": shape_points,
        "trips": trips_out,
    }


def write_schedule_bundle(path: Path = SCHEDULE_BUNDLE_PATH, gtfs_dir: Path = GTFS_DIR) -> Path:
    bundle = build_schedule_bundle(gtfs_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(bundle, separators=(",", ":"))
    path.write_text(raw)
    SCHEDULE_BUNDLE_GZ_PATH.write_bytes(gzip.compress(raw.encode("utf-8")))
    return path


def load_schedule_bundle(path: Path = SCHEDULE_BUNDLE_PATH) -> dict:
    if path.exists():
        return json.loads(path.read_text())
    if SCHEDULE_BUNDLE_GZ_PATH.exists():
        return json.loads(gzip.decompress(SCHEDULE_BUNDLE_GZ_PATH.read_bytes()))
    raise FileNotFoundError(path)
