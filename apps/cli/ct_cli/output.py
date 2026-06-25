"""Structured CLI output and error handling."""

from __future__ import annotations

import json
import sys
from typing import Any

EXIT_SUCCESS = 0
EXIT_USER_ERROR = 1
EXIT_SYSTEM_ERROR = 2


def emit_json(data: dict[str, Any]) -> None:
    print(json.dumps(data, indent=2, default=str))


def emit_success(data: dict[str, Any] | list[Any] | Any, *, as_json: bool) -> None:
    if as_json:
        payload = data if isinstance(data, dict) and "ok" in data else {"ok": True, "data": data}
        emit_json(payload)
    elif isinstance(data, dict):
        for key, value in data.items():
            print(f"{key}: {value}")
    else:
        print(data)


def emit_error(
    code: str,
    message: str,
    *,
    hint: str | None = None,
    as_json: bool,
    exit_code: int = EXIT_USER_ERROR,
) -> None:
    payload = {
        "ok": False,
        "error": {
            "code": code,
            "message": message,
            **({"hint": hint} if hint else {}),
        },
    }
    if as_json:
        emit_json(payload)
    else:
        print(f"Error [{code}]: {message}", file=sys.stderr)
        if hint:
            print(f"Hint: {hint}", file=sys.stderr)
    raise SystemExit(exit_code)
