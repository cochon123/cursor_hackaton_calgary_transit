"use client";

import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import { useControl } from "@vis.gl/react-maplibre";
import { useEffect, useRef } from "react";

interface DeckOverlayProps {
  layers: Layer[];
  onHover?: (info: PickingInfo | null) => void;
}

export function DeckOverlay({ layers, onHover }: DeckOverlayProps) {
  const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay({ interleaved: false }));
  const onHoverRef = useRef(onHover);
  onHoverRef.current = onHover;

  useEffect(() => {
    overlay.setProps({
      onHover: (info) => {
        onHoverRef.current?.(info.object ? info : null);
      },
    });
  }, [overlay]);

  useEffect(() => {
    overlay.setProps({ layers });
  }, [overlay, layers]);

  useEffect(() => {
    return () => {
      overlay.setProps({ layers: [], onHover: undefined });
    };
  }, [overlay]);

  return null;
}
