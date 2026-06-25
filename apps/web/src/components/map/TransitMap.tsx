"use client";

import type { PickingInfo } from "@deck.gl/core";
import type { Layer } from "@deck.gl/core";
import Map from "@vis.gl/react-maplibre";
import { useMemo, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { CALGARY_CENTER, getMapStyle } from "@/lib/constants";
import { useTheme } from "@/context/ThemeContext";
import { DeckOverlay } from "./DeckOverlay";
import { MapFlyTo, type FlyTarget } from "./MapFlyTo";
import type { SimVehicle } from "@/lib/schedule";
import { formatSimTime } from "@/lib/schedule";

interface TransitMapProps {
  layers: Layer[];
  className?: string;
  label?: string;
  labelPosition?: "left" | "right";
  flyTo?: FlyTarget | null;
}

function VehicleHoverCard({ vehicle }: { vehicle: SimVehicle }) {
  return (
    <div
      className="pointer-events-none min-w-[200px] rounded-lg border px-3 py-2 text-xs shadow-lg backdrop-blur-md"
      style={{
        borderColor: "var(--border)",
        background: "var(--panel-elevated)",
        color: "var(--foreground)",
      }}
    >
      <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: "var(--border)" }}>
        <span
          className="rounded px-2 py-0.5 text-[11px] font-bold"
          style={{ background: "var(--ct-red)", color: "#fff" }}
        >
          Route {vehicle.route_short_name}
        </span>
        <span className="font-medium">{vehicle.headsign}</span>
      </div>
      <dl className="mt-2 space-y-1" style={{ color: "var(--muted)" }}>
        {vehicle.route_long_name && (
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Line</dt>
            <dd style={{ color: "var(--foreground)" }}>{vehicle.route_long_name}</dd>
          </div>
        )}
        {vehicle.current_stop && (
          <div>
            <dt className="text-[10px] uppercase tracking-wide">At / last stop</dt>
            <dd style={{ color: "var(--foreground)" }}>{vehicle.current_stop}</dd>
          </div>
        )}
        {vehicle.next_stop && (
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Next stop</dt>
            <dd style={{ color: "var(--foreground)" }}>{vehicle.next_stop}</dd>
          </div>
        )}
        <div>
          <dt className="text-[10px] uppercase tracking-wide">Scheduled time</dt>
          <dd style={{ color: "var(--foreground)" }}>
            {formatSimTime(vehicle.scheduled_time_sec)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide">Trip</dt>
          <dd className="font-mono text-[10px]" style={{ color: "var(--foreground)" }}>
            {vehicle.trip_id}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function TransitMap({
  layers,
  className = "",
  label,
  labelPosition = "left",
  flyTo = null,
}: TransitMapProps) {
  const { theme } = useTheme();
  const [hoverInfo, setHoverInfo] = useState<PickingInfo | null>(null);
  const mapStyle = useMemo(() => getMapStyle(theme), [theme]);

  const initialViewState = useMemo(
    () => ({
      longitude: CALGARY_CENTER.longitude,
      latitude: CALGARY_CENTER.latitude,
      zoom: CALGARY_CENTER.zoom,
      pitch: CALGARY_CENTER.pitch,
      bearing: CALGARY_CENTER.bearing,
    }),
    []
  );

  const hoverVehicle = hoverInfo?.object as SimVehicle | undefined;

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {label && (
        <div
          className={`pointer-events-none absolute top-3 z-10 rounded-md px-3 py-1.5 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm ${
            labelPosition === "right" ? "right-3" : "left-3"
          }`}
          style={{
            background: "var(--map-label-bg)",
            color: "var(--foreground)",
          }}
        >
          {label}
        </div>
      )}
      <Map
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={{ width: "100%", height: "100%" }}
        attributionControl={false}
      >
        <MapFlyTo target={flyTo} />
        <DeckOverlay
          layers={layers}
          onHover={(info) => setHoverInfo(info)}
        />
      </Map>
      {hoverVehicle && hoverInfo && (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: hoverInfo.x + 12,
            top: hoverInfo.y + 12,
          }}
        >
          <VehicleHoverCard vehicle={hoverVehicle} />
        </div>
      )}
    </div>
  );
}
