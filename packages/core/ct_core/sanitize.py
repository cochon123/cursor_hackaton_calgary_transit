"""Sanitize GeoJSON property values for JSON API responses."""

from __future__ import annotations

import math
from typing import Any


def clean_value(value: Any) -> Any:
    if value is None:
        return ""
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return ""
    if isinstance(value, str) and value.lower() == "nan":
        return ""
    return value


def clean_properties(props: dict[str, Any]) -> dict[str, Any]:
    return {key: clean_value(val) for key, val in props.items()}


def clean_feature(feature: dict) -> dict:
    props = dict(feature.get("properties") or {})
    return {**feature, "properties": clean_properties(props)}
