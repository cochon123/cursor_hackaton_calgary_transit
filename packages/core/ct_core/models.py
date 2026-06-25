from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class RouteSummary(BaseModel):
    route_id: str
    route_short_name: str
    route_long_name: str = ""
    route_color: str = ""
    frequency_factor: float = 1.0


class StopSummary(BaseModel):
    stop_id: str
    stop_name: str = ""
    stop_code: str = ""
    lon: float
    lat: float


class NetworkSummary(BaseModel):
    agency: str = "Calgary Transit"
    route_count: int
    unique_route_names: int
    stop_count: int
    trip_count: int
    total_km: float


class ScenarioCreate(BaseModel):
    name: str
    copy_from: str | None = Field(default=None, description="Source scenario id; defaults to baseline")


class ScenarioOut(BaseModel):
    id: str
    name: str
    created_at: datetime
    patches: list[dict[str, Any]]
    is_baseline: bool


class PatchRequest(BaseModel):
    patches: list[dict[str, Any]]


class FrequencyPatch(BaseModel):
    op: Literal["multiply_frequency"]
    route_short_name: str
    factor: float
    days: list[str] = Field(default_factory=lambda: ["weekday"])


class ExportGeoJSONRequest(BaseModel):
    scenario: str | None = None


class VehiclePosition(BaseModel):
    id: str | None = None
    trip_id: str | None = None
    route_id: str | None = None
    lat: float | None = None
    lon: float | None = None
    bearing: float | None = None
    speed: float | None = None
    timestamp: int | None = None
