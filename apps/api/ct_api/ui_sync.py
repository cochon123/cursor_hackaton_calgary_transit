"""Broadcast UI sync events to connected WebSocket clients."""

from __future__ import annotations

from typing import Any

from fastapi import Request


async def ui_command(request: Request, action: str, **payload: Any) -> None:
    await request.app.state.event_bus.broadcast("UI_COMMAND", action=action, **payload)


async def sync_route_focus(request: Request, route: str) -> None:
    geo = request.app.state.geo
    feature = geo.get_route(route)
    bounds = None
    if feature and feature.get("geometry", {}).get("coordinates"):
        coords = feature["geometry"]["coordinates"]
        lons = [c[0] for c in coords]
        lats = [c[1] for c in coords]
        bounds = {
            "west": min(lons),
            "east": max(lons),
            "south": min(lats),
            "north": max(lats),
        }
    await ui_command(request, "focus_route", route=route, bounds=bounds)


async def sync_frequency_hour(request: Request, hour: int, route: str | None = None) -> None:
    await ui_command(
        request,
        "show_frequency",
        hour=hour,
        route=route,
        enabled=True,
    )


async def sync_live_vehicles(request: Request) -> None:
    await ui_command(request, "show_live", enabled=True)
    await request.app.state.event_bus.broadcast("LAYER_REFRESH", layers=["vehicles"])
