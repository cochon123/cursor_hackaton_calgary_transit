from fastapi import APIRouter, HTTPException, Query, Request

from ct_core.config import VEHICLE_POSITIONS_PB
from ct_core.gtfs_rt import decode_vehicle_positions

from ct_api.ui_events import emit_ui_command

live_router = APIRouter(prefix="/live", tags=["live"])


@live_router.get("/vehicles")
async def live_vehicles(
    request: Request,
    sync_ui: bool = Query(default=False),
):
    if not VEHICLE_POSITIONS_PB.exists():
        raise HTTPException(status_code=422, detail="GTFS-RT vehicle feed not found")
    vehicles = decode_vehicle_positions(VEHICLE_POSITIONS_PB)
    result = {
        "count": len(vehicles),
        "vehicles": [v.model_dump() for v in vehicles],
        "source": str(VEHICLE_POSITIONS_PB),
    }
    if sync_ui:
        await emit_ui_command(request, action="show_live")
        await request.app.state.event_bus.broadcast("LAYER_REFRESH", layers=["vehicles"])
    return result
