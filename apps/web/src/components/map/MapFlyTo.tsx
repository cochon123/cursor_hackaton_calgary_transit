"use client";

import { useEffect } from "react";
import { useMap } from "@vis.gl/react-maplibre";

export interface FlyTarget {
  longitude: number;
  latitude: number;
  zoom: number;
}

export function MapFlyTo({ target }: { target: FlyTarget | null }) {
  const { current: map } = useMap();

  useEffect(() => {
    if (!map || !target) return;
    map.flyTo({
      center: [target.longitude, target.latitude],
      zoom: target.zoom,
      duration: 1400,
      essential: true,
    });
  }, [map, target?.longitude, target?.latitude, target?.zoom, target]);

  return null;
}
