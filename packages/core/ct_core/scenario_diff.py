"""Build scenario diff GeoJSON from patch list."""

from __future__ import annotations

from typing import Any

from ct_core.geojson_store import GeoJSONStore
from ct_core.patches import frequency_factor_for_route


def build_scenario_diff(geo: GeoJSONStore, patches: list[dict[str, Any]]) -> dict:
    features: list[dict] = []
    modified_names: set[str] = set()

    for patch in patches:
        op = patch.get("op")
        if op == "multiply_frequency":
            name = str(patch.get("route_short_name", ""))
            if name:
                modified_names.add(name)

    for short_name in sorted(modified_names):
        factor = frequency_factor_for_route(patches, short_name)
        for feature in geo.list_routes(short_name=short_name):
            props = dict(feature.get("properties") or {})
            features.append(
                {
                    "type": "Feature",
                    "geometry": feature.get("geometry"),
                    "properties": {
                        "route_id": props.get("route_id"),
                        "route_short_name": short_name,
                        "change_type": "modified",
                        "frequency_factor": factor,
                    },
                }
            )

    return {
        "type": "FeatureCollection",
        "features": features,
        "stats": {
            "routes_added": 0,
            "routes_removed": 0,
            "routes_modified": len(modified_names),
            "trips_delta": 0,
        },
    }
