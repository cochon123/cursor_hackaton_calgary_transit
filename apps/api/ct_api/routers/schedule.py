from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, JSONResponse

from ct_core.schedule_sim import (
    load_schedule_bundle,
    SCHEDULE_BUNDLE_GZ_PATH,
    SCHEDULE_BUNDLE_PATH,
)

schedule_router = APIRouter(tags=["schedule"])

_bundle_cache: dict | None = None


def _get_bundle() -> dict:
    global _bundle_cache
    if _bundle_cache is not None:
        return _bundle_cache
    try:
        _bundle_cache = load_schedule_bundle()
    except FileNotFoundError:
        raise HTTPException(
            status_code=422,
            detail=f"Schedule bundle missing. Run: python3 scripts/process_schedule.py "
            f"(expected {SCHEDULE_BUNDLE_PATH})",
        )
    return _bundle_cache


@schedule_router.get("/schedule/bundle")
async def schedule_bundle():
    bundle = _get_bundle()
    return JSONResponse(
        content=bundle,
        headers={"Cache-Control": "public, max-age=3600"},
    )


@schedule_router.get("/schedule/bundle.gz")
async def schedule_bundle_gzip():
    if not SCHEDULE_BUNDLE_GZ_PATH.exists():
        if not SCHEDULE_BUNDLE_PATH.exists():
            raise HTTPException(
                status_code=422,
                detail="Schedule bundle missing. Run: python3 scripts/process_schedule.py",
            )
        from ct_core.schedule_sim import write_schedule_bundle

        write_schedule_bundle()
    return FileResponse(
        SCHEDULE_BUNDLE_GZ_PATH,
        media_type="application/gzip",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@schedule_router.get("/schedule/meta")
async def schedule_meta():
    bundle = _get_bundle()
    return {
        "trip_count": len(bundle.get("trips", [])),
        "shape_count": len(bundle.get("shapes", [])),
        "route_count": len(bundle.get("routes", [])),
        "timezone": bundle.get("timezone", "America/Edmonton"),
        "version": bundle.get("version", 1),
    }
