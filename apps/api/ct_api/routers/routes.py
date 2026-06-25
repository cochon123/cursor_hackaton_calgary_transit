from fastapi import APIRouter, HTTPException, Query, Request

from ct_core.bounds import feature_bounds
from ct_core.models import RouteSummary
from ct_core.patches import frequency_factor_for_route
from ct_core.sanitize import clean_properties

from ct_api.deps import get_geo, get_scenario_patches
from ct_api.ui_events import emit_ui_command

routes_router = APIRouter(prefix="/routes", tags=["routes"])


def _route_summary(feature: dict, patches: list) -> RouteSummary:
    props = feature["properties"]
    short_name = str(props.get("route_short_name", ""))
    if short_name == "nan":
        short_name = ""
    return RouteSummary(
        route_id=str(props["route_id"]),
        route_short_name=short_name,
        route_long_name=str(props.get("route_long_name", "")),
        route_color=str(props.get("route_color", "")),
        frequency_factor=frequency_factor_for_route(patches, short_name),
    )


@routes_router.get("")
def list_routes(
    request: Request,
    short_name: str | None = Query(default=None),
    scenario: str | None = Query(default=None),
    format: str | None = Query(default=None, description="Use 'geojson' for map layers"),
):
    geo = get_geo(request)
    patches = get_scenario_patches(request, scenario)
    features = geo.list_routes(short_name=short_name)
    if format == "geojson":
        enriched = []
        for f in features:
            props = clean_properties(dict(f.get("properties") or {}))
            short = str(props.get("route_short_name", ""))
            props["frequency_factor"] = frequency_factor_for_route(patches, short)
            enriched.append({**f, "properties": props})
        return {"type": "FeatureCollection", "features": enriched}
    return {"routes": [_route_summary(f, patches).model_dump() for f in features]}


@routes_router.get("/{route_id}")
async def get_route(
    request: Request,
    route_id: str,
    scenario: str | None = Query(default=None),
    sync_ui: bool = Query(default=False),
):
    geo = get_geo(request)
    patches = get_scenario_patches(request, scenario)
    feature = geo.get_route(route_id)
    if feature is None:
        raise HTTPException(
            status_code=422,
            detail={"code": "ROUTE_NOT_FOUND", "message": f"No route '{route_id}'"},
        )
    geom = feature["geometry"]
    coords = geom.get("coordinates", [])
    summary = _route_summary(feature, patches).model_dump()
    if sync_ui:
        bounds = feature_bounds(feature)
        await emit_ui_command(
            request,
            action="focus_route",
            route=summary["route_short_name"] or route_id,
            bounds=bounds,
        )
    return {
        **summary,
        "point_count": len(coords),
        "geometry": geom,
    }


@routes_router.get("/{route_id}/geometry")
def get_route_geometry(request: Request, route_id: str):
    geo = get_geo(request)
    geometry = geo.get_route_geometry(route_id)
    if geometry is None:
        raise HTTPException(
            status_code=422,
            detail={"code": "ROUTE_NOT_FOUND", "message": f"No route '{route_id}'"},
        )
    return geometry
