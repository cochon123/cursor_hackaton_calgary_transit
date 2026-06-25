from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from ct_api.event_bus import EventBus

ws_router = APIRouter(tags=["websocket"])


@ws_router.websocket("/ws/events")
async def ws_events(websocket: WebSocket):
    bus: EventBus = websocket.app.state.event_bus
    await bus.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await bus.disconnect(websocket)
