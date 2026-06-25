from typing import Any


def apply_patches(existing: list[dict[str, Any]], new_patches: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Append patches to a scenario (transactional at caller level)."""
    return list(existing) + list(new_patches)


def validate_patch(patch: dict[str, Any]) -> None:
    op = patch.get("op")
    if op == "multiply_frequency":
        if "route_short_name" not in patch or "factor" not in patch:
            raise ValueError("multiply_frequency requires route_short_name and factor")
        factor = patch["factor"]
        if not isinstance(factor, (int, float)) or factor <= 0:
            raise ValueError("factor must be a positive number")
        return
    raise ValueError(f"Unsupported patch op: {op}")


def frequency_factor_for_route(
    patches: list[dict[str, Any]],
    route_short_name: str,
    day: str = "weekday",
) -> float:
    factor = 1.0
    for patch in patches:
        if patch.get("op") != "multiply_frequency":
            continue
        if str(patch.get("route_short_name")) != str(route_short_name):
            continue
        days = patch.get("days") or ["weekday", "weekend", "saturday", "sunday"]
        if day not in days and days != ["weekday", "weekend"]:
            continue
        factor *= float(patch.get("factor", 1.0))
    return factor
