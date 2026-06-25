"""HTTP client for the Calgary Transit FastAPI backend."""

from __future__ import annotations

import os
from typing import Any

import httpx

DEFAULT_BASE_URL = "http://localhost:8000"
ENV_API_URL = "CT_API_URL"


class ApiError(Exception):
    """Raised when the API returns an error response."""

    def __init__(
        self,
        code: str,
        message: str,
        *,
        hint: str | None = None,
        status_code: int | None = None,
        user_error: bool = True,
    ) -> None:
        self.code = code
        self.message = message
        self.hint = hint
        self.status_code = status_code
        self.user_error = user_error
        super().__init__(message)


class ApiClient:
    def __init__(self, base_url: str | None = None, *, timeout: float = 60.0) -> None:
        self.base_url = (base_url or os.environ.get(ENV_API_URL, DEFAULT_BASE_URL)).rstrip("/")
        self.api_v1 = f"{self.base_url}/api/v1"
        self.timeout = timeout

    def _url(self, path: str) -> str:
        path = path if path.startswith("/") else f"/{path}"
        return f"{self.api_v1}{path}"

    def request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json: dict[str, Any] | list[Any] | None = None,
    ) -> Any:
        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.request(
                    method,
                    self._url(path),
                    params=params,
                    json=json,
                )
        except httpx.ConnectError as exc:
            raise ApiError(
                "API_UNAVAILABLE",
                f"Cannot connect to API at {self.base_url}",
                hint="Start the server: cd apps/api && uvicorn ct_api.main:app --reload --port 8000",
                user_error=False,
            ) from exc
        except httpx.TimeoutException as exc:
            raise ApiError(
                "API_TIMEOUT",
                f"Request timed out after {self.timeout}s",
                hint="Check server load or increase timeout",
                user_error=False,
            ) from exc
        except httpx.HTTPError as exc:
            raise ApiError(
                "HTTP_ERROR",
                str(exc),
                user_error=False,
            ) from exc

        return self._parse_response(response)

    def _parse_response(self, response: httpx.Response) -> Any:
        body: Any = None
        if response.content:
            try:
                body = response.json()
            except ValueError:
                body = {"raw": response.text}

        if response.is_success:
            if isinstance(body, dict) and body.get("ok") is False:
                err = body.get("error", {})
                raise ApiError(
                    err.get("code", "API_ERROR"),
                    err.get("message", "Unknown API error"),
                    hint=err.get("hint"),
                    status_code=response.status_code,
                    user_error=response.status_code < 500,
                )
            return body

        if isinstance(body, dict) and body.get("ok") is False:
            err = body.get("error", {})
            raise ApiError(
                err.get("code", "API_ERROR"),
                err.get("message", response.text or response.reason_phrase),
                hint=err.get("hint"),
                status_code=response.status_code,
                user_error=response.status_code < 500,
            )

        if response.status_code == 404:
            raise ApiError(
                "NOT_FOUND",
                body.get("detail", "Resource not found") if isinstance(body, dict) else "Not found",
                status_code=404,
            )

        user_error = response.status_code < 500
        message = response.text or response.reason_phrase
        if isinstance(body, dict) and "detail" in body:
            message = str(body["detail"])
        raise ApiError(
            "API_ERROR" if user_error else "SERVER_ERROR",
            message,
            status_code=response.status_code,
            user_error=user_error,
        )

    def health_check(self) -> dict[str, Any]:
        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.get(f"{self.base_url}/health")
                if response.is_success:
                    return response.json() if response.content else {"status": "ok"}
        except httpx.HTTPError:
            pass
        return self.request("GET", "/network/summary")

    def init(self) -> dict[str, Any]:
        try:
            return self.request("POST", "/init")
        except ApiError as exc:
            if exc.code in ("NOT_FOUND", "API_ERROR") and exc.status_code == 404:
                summary = self.health_check()
                return {"status": "ready", "via": "health_check", **summary}
            raise

    def list_routes(self, *, scenario: str | None = None) -> Any:
        params: dict[str, Any] = {}
        if scenario:
            params["scenario"] = scenario
        return self.request("GET", "/routes", params=params or None)

    def show_route(self, route: str, *, sync_ui: bool = False) -> Any:
        params = {"sync_ui": "true"} if sync_ui else None
        return self.request("GET", f"/routes/{route}", params=params)

    def create_scenario(self, name: str) -> Any:
        return self.request("POST", "/scenarios", json={"name": name})

    def apply_patch(
        self,
        scenario_id: str,
        patch: dict[str, Any],
        *,
        dry_run: bool = False,
    ) -> Any:
        params = {"dry_run": "true"} if dry_run else None
        return self.request("POST", f"/scenarios/{scenario_id}/patches", json=patch, params=params)

    def analyze_frequency(
        self,
        *,
        route: str | None = None,
        hour: int | None = None,
        sync_ui: bool = False,
    ) -> Any:
        params: dict[str, Any] = {}
        if route is not None:
            params["route"] = route
        if hour is not None:
            params["hour"] = hour
        if sync_ui:
            params["sync_ui"] = "true"
        return self.request("GET", "/analyze/frequency", params=params or None)

    def live_vehicles(self, *, sync_ui: bool = False) -> Any:
        params = {"sync_ui": "true"} if sync_ui else None
        return self.request("GET", "/live/vehicles", params=params)

    def export_geojson(self, scenario_id: str) -> Any:
        return self.request("POST", "/export/geojson", json={"scenario": scenario_id})
