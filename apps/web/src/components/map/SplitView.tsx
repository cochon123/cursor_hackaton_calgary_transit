"use client";

import { useMemo } from "react";
import type { Layer } from "@deck.gl/core";
import type { RouteFeature, ScenarioDiffFeature } from "@/lib/types";
import { TransitMap } from "./TransitMap";
import {
  createRouteLayer,
  createScenarioDiffLayers,
} from "./layers";

interface SplitViewProps {
  baselineRoutes: RouteFeature[];
  scenarioRoutes: RouteFeature[];
  diffFeatures: ScenarioDiffFeature[];
  showDiffOverlay: boolean;
}

export function SplitView({
  baselineRoutes,
  scenarioRoutes,
  diffFeatures,
  showDiffOverlay,
}: SplitViewProps) {
  const baselineLayers = useMemo(() => {
    const layers: Layer[] = [
      createRouteLayer(baselineRoutes, { opacity: 0.55, widthScale: 0.9, layerId: "routes-baseline" }),
    ];
    if (showDiffOverlay && diffFeatures.length) {
      layers.push(...createScenarioDiffLayers(diffFeatures, "baseline"));
    }
    return layers;
  }, [baselineRoutes, diffFeatures, showDiffOverlay]);

  const proposedLayers = useMemo(() => {
    const layers: Layer[] = [
      createRouteLayer(scenarioRoutes, { opacity: 0.95, widthScale: 1.2, layerId: "routes-proposed" }),
    ];
    if (showDiffOverlay && diffFeatures.length) {
      layers.push(...createScenarioDiffLayers(diffFeatures, "proposed"));
    }
    return layers;
  }, [scenarioRoutes, diffFeatures, showDiffOverlay]);

  return (
    <div className="grid h-full w-full grid-cols-2 gap-1" style={{ background: "var(--background)" }}>
      <TransitMap layers={baselineLayers} label="Baseline" labelPosition="right" />
      <TransitMap layers={proposedLayers} label="Proposed" />
    </div>
  );
}
