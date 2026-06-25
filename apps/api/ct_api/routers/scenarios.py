import json

from fastapi import APIRouter, HTTPException, Request, Response

from ct_core.config import EXPORTS_DIR, PROCESSED_DIR
from ct_core.db import BASELINE_ID, ScenarioRow, create_scenario, scenario_to_dict
from ct_core.models import ExportGeoJSONRequest, PatchRequest, ScenarioCreate, ScenarioOut
from ct_core.patches import apply_patches, frequency_factor_for_route, validate_patch
from ct_core.scenario_diff import build_scenario_diff
from sqlalchemy import select

from ct_api.deps import get_geo, get_session_factory

scenarios_router = APIRouter(prefix="/scenarios", tags=["scenarios"])


@scenarios_router.get("")
def list_scenarios(request: Request):
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        rows = session.scalars(select(ScenarioRow).order_by(ScenarioRow.created_at)).all()
        return {"scenarios": [ScenarioOut(**scenario_to_dict(r)).model_dump(mode="json") for r in rows]}


@scenarios_router.post("", status_code=201)
async def create_scenario_endpoint(request: Request, body: ScenarioCreate):
    SessionLocal = get_session_factory(request)
    try:
        with SessionLocal() as session:
            row = create_scenario(session, body.name, body.copy_from)
            result = ScenarioOut(**scenario_to_dict(row)).model_dump(mode="json")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    await request.app.state.event_bus.broadcast(
        "SCENARIO_UPDATED", scenario_id=result["id"], action="created"
    )
    return result


@scenarios_router.get("/{scenario_id}")
def get_scenario(request: Request, scenario_id: str):
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario_id)
        if row is None:
            raise HTTPException(status_code=422, detail=f"Scenario not found: {scenario_id}")
        return ScenarioOut(**scenario_to_dict(row)).model_dump(mode="json")


@scenarios_router.get("/{scenario_id}/diff")
def get_scenario_diff(request: Request, scenario_id: str):
    if scenario_id == BASELINE_ID:
        return {
            "type": "FeatureCollection",
            "features": [],
            "stats": {"routes_added": 0, "routes_removed": 0, "routes_modified": 0, "trips_delta": 0},
        }
    SessionLocal = get_session_factory(request)
    geo = get_geo(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario_id)
        if row is None:
            raise HTTPException(status_code=404, detail=f"Scenario not found: {scenario_id}")
        return build_scenario_diff(geo, list(row.patches or []))


@scenarios_router.delete("/{scenario_id}", status_code=204, response_class=Response)
async def delete_scenario(request: Request, scenario_id: str):
    if scenario_id == BASELINE_ID:
        raise HTTPException(status_code=422, detail="Cannot delete baseline scenario")
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario_id)
        if row is None:
            raise HTTPException(status_code=422, detail=f"Scenario not found: {scenario_id}")
        session.delete(row)
        session.commit()
    await request.app.state.event_bus.broadcast("SCENARIO_UPDATED", scenario_id=scenario_id, action="deleted")
    return Response(status_code=204)


@scenarios_router.post("/{scenario_id}/patches")
async def apply_scenario_patches(request: Request, scenario_id: str, body: PatchRequest):
    if scenario_id == BASELINE_ID:
        raise HTTPException(status_code=422, detail="Cannot patch baseline scenario")
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario_id)
        if row is None:
            raise HTTPException(status_code=422, detail=f"Scenario not found: {scenario_id}")
        try:
            for patch in body.patches:
                validate_patch(patch)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        row.patches = apply_patches(row.patches or [], body.patches)
        session.commit()
        session.refresh(row)
        result = ScenarioOut(**scenario_to_dict(row)).model_dump(mode="json")
    await request.app.state.event_bus.broadcast("SCENARIO_UPDATED", scenario_id=scenario_id, action="patched")
    await request.app.state.event_bus.broadcast("LAYER_REFRESH", layers=["routes", "diff"])
    return result


network_router = APIRouter(prefix="/network", tags=["network"])


@network_router.get("/summary")
def network_summary(request: Request):
    geo = get_geo(request)
    summary_path = PROCESSED_DIR / "network_summary.json"
    base = json.loads(summary_path.read_text()) if summary_path.exists() else {}
    return {
        "agency": "Calgary Transit",
        "route_count": base.get("route_count", len(geo.list_routes())),
        "unique_route_names": base.get("unique_route_names", 0),
        "stop_count": base.get("stop_count", len(geo.stops_fc["features"])),
        "trip_count": base.get("trip_count", 0),
        "total_km": geo.total_route_km(),
    }


export_router = APIRouter(prefix="/export", tags=["export"])


@export_router.post("/geojson")
async def export_geojson(request: Request, body: ExportGeoJSONRequest | None = None):
    geo = get_geo(request)
    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
    scenario_id = (body.scenario if body else None) or BASELINE_ID
    out_path = EXPORTS_DIR / f"network-{scenario_id}.geojson"
    bundle = geo.export_bundle()
    out_path.write_text(json.dumps(bundle))
    await request.app.state.event_bus.broadcast("EXPORT_READY", path=str(out_path))
    return {"ok": True, "path": str(out_path), "feature_count": len(bundle["features"])}
