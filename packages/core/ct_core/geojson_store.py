import json
from pathlib import Path

from shapely.geometry import LineString, shape

from ct_core.sanitize import clean_feature, clean_properties


class GeoJSONStore:
    """In-memory index over processed routes/stops GeoJSON."""

    def __init__(self, routes_path: Path, stops_path: Path):
        self.routes_fc = json.loads(routes_path.read_text())
        self.stops_fc = json.loads(stops_path.read_text())
        self.routes_fc["features"] = [clean_feature(f) for f in self.routes_fc["features"]]
        self.stops_fc["features"] = [clean_feature(f) for f in self.stops_fc["features"]]
        self._routes_by_id: dict[str, dict] = {}
        self._routes_by_short_name: dict[str, list[dict]] = {}
        self._stops_by_id: dict[str, dict] = {}

        for feature in self.routes_fc["features"]:
            props = feature["properties"]
            route_id = str(props["route_id"])
            short_name = str(props.get("route_short_name", ""))
            self._routes_by_id[route_id] = feature
            self._routes_by_short_name.setdefault(short_name, []).append(feature)

        for feature in self.stops_fc["features"]:
            stop_id = str(feature["properties"]["stop_id"])
            self._stops_by_id[stop_id] = feature

    def list_routes(self, short_name: str | None = None) -> list[dict]:
        if short_name is not None:
            return list(self._routes_by_short_name.get(str(short_name), []))
        return list(self._routes_by_id.values())

    def get_route(self, route_id: str) -> dict | None:
        if route_id in self._routes_by_id:
            return self._routes_by_id[route_id]
        matches = self._routes_by_short_name.get(route_id, [])
        return matches[0] if matches else None

    def get_route_geometry(self, route_id: str) -> dict | None:
        feature = self.get_route(route_id)
        if not feature:
            return None
        return {
            "type": "Feature",
            "properties": feature["properties"],
            "geometry": feature["geometry"],
        }

    def list_stops(
        self,
        bbox: tuple[float, float, float, float] | None = None,
        stop_ids: set[str] | None = None,
    ) -> list[dict]:
        features = list(self._stops_by_id.values())
        if stop_ids is not None:
            features = [f for f in features if str(f["properties"]["stop_id"]) in stop_ids]
        if bbox is None:
            return features
        min_lon, min_lat, max_lon, max_lat = bbox
        out = []
        for feature in features:
            lon, lat = feature["geometry"]["coordinates"]
            if min_lon <= lon <= max_lon and min_lat <= lat <= max_lat:
                out.append(feature)
        return out

    def get_stop(self, stop_id: str) -> dict | None:
        return self._stops_by_id.get(stop_id)

    def total_route_km(self) -> float:
        total_m = 0.0
        seen_shapes: set[str] = set()
        for feature in self.routes_fc["features"]:
            route_id = feature["properties"]["route_id"]
            if route_id in seen_shapes:
                continue
            seen_shapes.add(route_id)
            geom = shape(feature["geometry"])
            if isinstance(geom, LineString):
                # Rough planimetric length in meters (Calgary ~51°N)
                coords = list(geom.coords)
                for (lon1, lat1), (lon2, lat2) in zip(coords, coords[1:]):
                    dx = (lon2 - lon1) * 85000
                    dy = (lat2 - lat1) * 111000
                    total_m += (dx * dx + dy * dy) ** 0.5
        return round(total_m / 1000, 2)

    def export_bundle(self) -> dict:
        return {
            "type": "FeatureCollection",
            "features": self.routes_fc["features"] + self.stops_fc["features"],
        }
