from fastapi import Request


async def emit_ui_command(request: Request, **payload) -> None:
    await request.app.state.event_bus.broadcast("UI_COMMAND", **payload)
