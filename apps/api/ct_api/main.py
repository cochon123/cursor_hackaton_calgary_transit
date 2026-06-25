from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ct_core.config import ROUTES_GEOJSON, STOPS_GEOJSON
from ct_core.db import get_engine, init_db
from ct_core.geojson_store import GeoJSONStore

from ct_api.event_bus import EventBus
from ct_api.routers.analyze import analyze_router
from ct_api.routers.live import live_router
from ct_api.routers.routes import routes_router
from ct_api.routers.scenarios import export_router, network_router, scenarios_router
from ct_api.routers.schedule import schedule_router
from ct_api.routers.stops import stops_router
from ct_api.routers.ws import ws_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not ROUTES_GEOJSON.exists() or not STOPS_GEOJSON.exists():
        raise RuntimeError(
            f"Missing processed GeoJSON. Run: python3 scripts/process_gtfs.py "
            f"(expected {ROUTES_GEOJSON} and {STOPS_GEOJSON})"
        )
    app.state.geo = GeoJSONStore(ROUTES_GEOJSON, STOPS_GEOJSON)
    app.state.gtfs_index = None
    app.state.session_factory = init_db(get_engine())
    app.state.event_bus = EventBus()
    yield


app = FastAPI(
    title="Calgary Transit Agent Design Tool API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(routes_router, prefix="/api/v1")
app.include_router(stops_router, prefix="/api/v1")
app.include_router(network_router, prefix="/api/v1")
app.include_router(scenarios_router, prefix="/api/v1")
app.include_router(analyze_router, prefix="/api/v1")
app.include_router(live_router, prefix="/api/v1")
app.include_router(schedule_router, prefix="/api/v1")
app.include_router(export_router, prefix="/api/v1")
app.include_router(ws_router)


@app.get("/health")
def health():
    return {"ok": True, "service": "ct-api", "version": "1.0.0"}
