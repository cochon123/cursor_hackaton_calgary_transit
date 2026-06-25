from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT / "data"
PROCESSED_DIR = DATA_DIR / "processed"
RAW_DIR = DATA_DIR / "raw"
GTFS_DIR = RAW_DIR / "gtfs"
DB_PATH = DATA_DIR / "ct.db"
ROUTES_GEOJSON = PROCESSED_DIR / "routes.geojson"
STOPS_GEOJSON = PROCESSED_DIR / "stops.geojson"
SCHEDULE_BUNDLE = PROCESSED_DIR / "schedule_bundle.json"
VEHICLE_POSITIONS_PB = RAW_DIR / "gtfs-rt-vehicle-positions.pb"
EXPORTS_DIR = ROOT / "exports"
