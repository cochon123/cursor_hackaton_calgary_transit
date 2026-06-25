from pathlib import Path

from google.transit import gtfs_realtime_pb2

from ct_core.models import VehiclePosition


def decode_vehicle_positions(path: Path) -> list[VehiclePosition]:
    feed = gtfs_realtime_pb2.FeedMessage()
    feed.ParseFromString(path.read_bytes())
    out: list[VehiclePosition] = []
    for entity in feed.entity:
        if not entity.HasField("vehicle"):
            continue
        v = entity.vehicle
        pos = v.position if v.HasField("position") else None
        out.append(
            VehiclePosition(
                id=entity.id or None,
                trip_id=v.trip.trip_id if v.HasField("trip") and v.trip.trip_id else None,
                route_id=v.trip.route_id if v.HasField("trip") and v.trip.route_id else None,
                lat=pos.latitude if pos else None,
                lon=pos.longitude if pos else None,
                bearing=pos.bearing if pos and pos.bearing else None,
                speed=pos.speed if pos and pos.speed else None,
                timestamp=v.timestamp if v.timestamp else None,
            )
        )
    return out
