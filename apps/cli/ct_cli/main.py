"""Calgary Transit Agent Design Tool CLI (`ct`)."""

from __future__ import annotations

import json
import shutil
from pathlib import Path
from typing import Annotated, Any, Optional

import typer

from ct_cli.client import ApiClient, ApiError, DEFAULT_BASE_URL
from ct_cli.output import EXIT_SYSTEM_ERROR, EXIT_USER_ERROR, emit_error, emit_success

app = typer.Typer(
    name="ct",
    help="Calgary Transit Agent Design Tool — agent-first CLI for network design.",
    no_args_is_help=True,
    add_completion=False,
)

route_app = typer.Typer(help="Browse routes.")
scenario_app = typer.Typer(help="Create and edit scenarios.")
analyze_app = typer.Typer(help="Run network analysis.")
live_app = typer.Typer(help="Live GTFS-RT data.")
export_app = typer.Typer(help="Export scenarios.")

app.add_typer(route_app, name="route")
app.add_typer(scenario_app, name="scenario")
app.add_typer(analyze_app, name="analyze")
app.add_typer(live_app, name="live")
app.add_typer(export_app, name="export")


def _resolve_api_url(api_url: str | None) -> str:
    return api_url or DEFAULT_BASE_URL


def _handle_api_error(exc: ApiError, *, as_json: bool) -> None:
    emit_error(
        exc.code,
        exc.message,
        hint=exc.hint,
        as_json=as_json,
        exit_code=EXIT_USER_ERROR if exc.user_error else EXIT_SYSTEM_ERROR,
    )


def _load_patch_file(path: Path, *, as_json: bool) -> dict[str, Any]:
    if not path.is_file():
        emit_error(
            "PATCH_NOT_FOUND",
            f"Patch file not found: {path}",
            hint="Provide a valid JSON patch file path",
            as_json=as_json,
        )
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        emit_error(
            "INVALID_PATCH",
            f"Invalid JSON in patch file: {exc}",
            hint="Patch must be valid JSON matching the patch schema",
            as_json=as_json,
        )
    if not isinstance(data, dict):
        emit_error(
            "INVALID_PATCH",
            "Patch file must contain a JSON object",
            as_json=as_json,
        )
    return data


def _write_export_files(result: Any, output_dir: Path) -> dict[str, Any]:
    output_dir.mkdir(parents=True, exist_ok=True)
    written: list[str] = []

    if isinstance(result, dict):
        if "path" in result:
            src = Path(result["path"]).resolve()
            if src.is_file():
                dest = (output_dir / src.name).resolve()
                if src == dest:
                    written.append(str(dest))
                else:
                    shutil.copy2(src, dest)
                    written.append(str(dest))
        if "files" in result and isinstance(result["files"], dict):
            for name, content in result["files"].items():
                dest = output_dir / name
                if isinstance(content, dict):
                    dest.write_text(json.dumps(content, indent=2), encoding="utf-8")
                else:
                    dest.write_text(str(content), encoding="utf-8")
                written.append(str(dest))
        if "geojson" in result and isinstance(result["geojson"], dict):
            for name, geo in result["geojson"].items():
                dest = output_dir / f"{name}.geojson"
                dest.write_text(json.dumps(geo, indent=2), encoding="utf-8")
                written.append(str(dest))

    return {"output_dir": str(output_dir.resolve()), "files": written}


@app.command("init")
def init_cmd(
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    api_url: Annotated[
        Optional[str],
        typer.Option("--api-url", envvar="CT_API_URL", help="API base URL."),
    ] = None,
    gtfs_path: Annotated[
        Optional[Path],
        typer.Option("--gtfs-path", help="GTFS directory (informational for v1)."),
    ] = None,
) -> None:
    """Initialize or verify the backend is ready (POST /api/v1/init or health check)."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.init()
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)

    payload: dict[str, Any] = {
        "status": "ready",
        "api_url": client.base_url,
        **(result if isinstance(result, dict) else {"data": result}),
    }
    if gtfs_path:
        payload["gtfs_path"] = str(gtfs_path.resolve())

    emit_success(payload, as_json=as_json)
    if not as_json:
        typer.echo(f"Calgary Transit Agent Design Tool ready at {client.base_url}")


@app.command("serve")
def serve_cmd(
    port: Annotated[int, typer.Option("--port", help="API port.")] = 8000,
    reload: Annotated[bool, typer.Option("--reload/--no-reload", help="Enable auto-reload.")] = True,
) -> None:
    """Print instructions to start the FastAPI backend (does not spawn uvicorn)."""
    reload_flag = " --reload" if reload else ""
    typer.echo("Start the Calgary Transit API server:")
    typer.echo("")
    typer.echo(f"  cd apps/api && uvicorn ct_api.main:app{reload_flag} --port {port}")
    typer.echo("")
    typer.echo("Optional — start the web dashboard:")
    typer.echo("")
    typer.echo("  cd apps/web && npm run dev")
    typer.echo("")
    typer.echo(f"API base URL: http://localhost:{port}/api/v1")


@route_app.command("list")
def route_list(
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    scenario: Annotated[
        Optional[str],
        typer.Option("--scenario", help="Scenario ID (default: baseline)."),
    ] = None,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """List all routes."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.list_routes(scenario=scenario)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@route_app.command("show")
def route_show(
    route: Annotated[str, typer.Argument(help="Route short name or ID.")],
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    sync_ui: Annotated[
        bool,
        typer.Option("--sync-ui", help="Sync the web dashboard to this route."),
    ] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Show route details and geometry."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.show_route(route, sync_ui=sync_ui)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@scenario_app.command("create")
def scenario_create(
    name: Annotated[str, typer.Argument(help="Scenario display name.")],
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Create a new scenario from the baseline network."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.create_scenario(name)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@scenario_app.command("apply")
def scenario_apply(
    scenario: Annotated[str, typer.Option("--scenario", help="Scenario ID.")],
    patch: Annotated[Path, typer.Option("--patch", help="JSON patch file.", exists=False)],
    dry_run: Annotated[
        bool,
        typer.Option("--dry-run", help="Validate patch without applying."),
    ] = False,
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Apply a JSON patch to a scenario."""
    patch_data = _load_patch_file(patch, as_json=as_json)
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.apply_patch(scenario, patch_data, dry_run=dry_run)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@analyze_app.command("frequency")
def analyze_frequency(
    route: Annotated[Optional[str], typer.Option("--route", help="Filter by route short name.")] = None,
    hour: Annotated[Optional[int], typer.Option("--hour", help="Hour of day (0-23).")] = None,
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    sync_ui: Annotated[
        bool,
        typer.Option("--sync-ui", help="Sync the web dashboard (heatmap + hour slider)."),
    ] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Analyze service frequency / headways."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.analyze_frequency(route=route, hour=hour, sync_ui=sync_ui)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@live_app.command("vehicles")
def live_vehicles(
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    sync_ui: Annotated[
        bool,
        typer.Option("--sync-ui", help="Enable live vehicle layer on the dashboard."),
    ] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Fetch live vehicle positions from GTFS-RT."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.live_vehicles(sync_ui=sync_ui)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)
    emit_success(result, as_json=as_json)


@export_app.command("geojson")
def export_geojson(
    scenario: Annotated[str, typer.Option("--scenario", help="Scenario ID.")],
    output: Annotated[Path, typer.Option("-o", "--output", help="Output directory.")] = Path("exports"),
    as_json: Annotated[bool, typer.Option("--json", help="Output JSON.")] = False,
    api_url: Annotated[Optional[str], typer.Option("--api-url", envvar="CT_API_URL")] = None,
) -> None:
    """Export scenario network as GeoJSON files."""
    client = ApiClient(_resolve_api_url(api_url))
    try:
        result = client.export_geojson(scenario)
    except ApiError as exc:
        _handle_api_error(exc, as_json=as_json)

    export_info = _write_export_files(result, output)
    payload = {"scenario": scenario, **export_info}
    if isinstance(result, dict):
        payload["api_response"] = result
    emit_success(payload, as_json=as_json)


if __name__ == "__main__":
    app()
