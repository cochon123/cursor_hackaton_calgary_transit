from fastapi import Request

from ct_core.config import GTFS_DIR
from ct_core.db import BASELINE_ID, ScenarioRow
from ct_core.geojson_store import GeoJSONStore
from ct_core.gtfs_index import GTFSIndex


def get_geo(request: Request) -> GeoJSONStore:
    return request.app.state.geo


def get_gtfs_index(request: Request) -> GTFSIndex:
    if request.app.state.gtfs_index is None:
        request.app.state.gtfs_index = GTFSIndex(GTFS_DIR)
    return request.app.state.gtfs_index


def get_session_factory(request: Request):
    return request.app.state.session_factory


def get_scenario_patches(request: Request, scenario_id: str | None) -> list:
    if not scenario_id or scenario_id == BASELINE_ID:
        return []
    SessionLocal = get_session_factory(request)
    with SessionLocal() as session:
        row = session.get(ScenarioRow, scenario_id)
        if row is None:
            return []
        return list(row.patches or [])
