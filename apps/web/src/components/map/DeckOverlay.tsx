"use client";

import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import { useControl } from "@vis.gl/react-maplibre";
import { useEffect } from "react";

interface DeckOverlayProps {
  layers: Layer[];
  onHover?: (info: PickingInfo | null) => void;
}

export function DeckOverlay({ layers, onHover }: DeckOverlayProps) {
  const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay({ interleaved: false }));

  useEffect(() => {
    overlay.setProps({
      layers,
      onHover: (info) => {
        onHover?.(info.object ? info : null);
      },
    });
    return () => {
      overlay.setProps({ layers: [], onHover: undefined });
    };
  }, [overlay, layers, onHover]);

  return null;
}
