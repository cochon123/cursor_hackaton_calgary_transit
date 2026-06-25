"""Pre-process GTFS schedule into a compact simulation bundle."""

from pathlib import Path

from ct_core.schedule_sim import (
    SCHEDULE_BUNDLE_GZ_PATH,
    SCHEDULE_BUNDLE_PATH,
    write_schedule_bundle,
)


def main():
    print("Building schedule simulation bundle from GTFS…")
    path = write_schedule_bundle()
    size_mb = path.stat().st_size / (1024 * 1024)
    gz_mb = SCHEDULE_BUNDLE_GZ_PATH.stat().st_size / (1024 * 1024)
    print(f"  → {path} ({size_mb:.1f} MB)")
    print(f"  → {SCHEDULE_BUNDLE_GZ_PATH} ({gz_mb:.1f} MB gzip)")


if __name__ == "__main__":
    main()
