"""Compute map bounds from GeoJSON features."""


def feature_bounds(feature: dict) -> dict | None:
    geom = feature.get("geometry")
    if not geom or geom.get("type") != "LineString":
        return None
    coords = geom.get("coordinates") or []
    if not coords:
        return None
    lons = [c[0] for c in coords]
    lats = [c[1] for c in coords]
    return {
        "min_lon": min(lons),
        "min_lat": min(lats),
        "max_lon": max(lons),
        "max_lat": max(lats),
        "center_lon": (min(lons) + max(lons)) / 2,
        "center_lat": (min(lats) + max(lats)) / 2,
    }
