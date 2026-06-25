from fastapi import APIRouter, Query, Request

from ct_core.config import GTFS_DIR
from ct_core.db import BASELINE_ID, ScenarioRow
from ct_core.frequency import analyze_frequency
from ct_core.frequency_grid import frequency_heatmap

from ct_api.deps import get_session_factory
from ct_api.ui_events import emit_ui_command

analyze_router = APIRouter(prefix="/analyze", tags=["analyze"])


def _patches_for_scenario(request: Request, scenario: str | None) -> list:
    if not scenario or scenario == BASELINE_ID:
        return []
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario)
        if row:
            return list(row.patches or [])
    return []


@analyze_router.get("/frequency")
async def frequency(
    request: Request,
    route: str | None = Query(default=None, description="route_short_name (omit for city heatmap)"),
    hour: int | None = Query(default=None, ge=0, le=23),
    scenario: str | None = Query(default=None),
    sync_ui: bool = Query(default=False),
):
    patches = _patches_for_scenario(request, scenario)
    hour_val = 7 if hour is None else hour

    if route:
        result = analyze_frequency(GTFS_DIR, route, hour=hour, patches=patches)
    else:
        result = frequency_heatmap(GTFS_DIR, hour_val, patches=patches)

    if sync_ui:
        await emit_ui_command(
            request,
            action="show_frequency",
            hour=hour_val,
            route=route,
        )
        await request.app.state.event_bus.broadcast("LAYER_REFRESH", layers=["frequency"])

    return result
