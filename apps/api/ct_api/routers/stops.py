from fastapi import APIRouter, HTTPException, Query, Request

from ct_core.models import StopSummary

from ct_api.deps import get_geo, get_gtfs_index

stops_router = APIRouter(prefix="/stops", tags=["stops"])


def _parse_bbox(bbox: str | None) -> tuple[float, float, float, float] | None:
    if not bbox:
        return None
    parts = [float(x.strip()) for x in bbox.split(",")]
    if len(parts) != 4:
        raise HTTPException(status_code=422, detail="bbox must be min_lon,min_lat,max_lon,max_lat")
    return parts[0], parts[1], parts[2], parts[3]


def _stop_summary(feature: dict) -> StopSummary:
    props = feature["properties"]
    lon, lat = feature["geometry"]["coordinates"]
    return StopSummary(
        stop_id=str(props["stop_id"]),
        stop_name=str(props.get("stop_name", "")),
        stop_code=str(props.get("stop_code", "")),
        lon=lon,
        lat=lat,
    )


@stops_router.get("")
def list_stops(
    request: Request,
    bbox: str | None = Query(default=None),
    route: str | None = Query(default=None, description="Filter by route_short_name"),
    format: str | None = Query(default=None, description="Use 'geojson' for map layers"),
):
    geo = get_geo(request)
    bbox_tuple = _parse_bbox(bbox)
    stop_ids = None
    if route:
        stop_ids = get_gtfs_index(request).stop_ids_for_route(route)
    features = geo.list_stops(bbox=bbox_tuple, stop_ids=stop_ids)
    if format == "geojson":
        return {"type": "FeatureCollection", "features": features}
    return {"stops": [_stop_summary(f).model_dump() for f in features], "count": len(features)}


@stops_router.get("/{stop_id}")
def get_stop(request: Request, stop_id: str):
    geo = get_geo(request)
    feature = geo.get_stop(stop_id)
    if feature is None:
        raise HTTPException(
            status_code=422,
            detail={"code": "STOP_NOT_FOUND", "message": f"No stop '{stop_id}'"},
        )
    return _stop_summary(feature).model_dump()
