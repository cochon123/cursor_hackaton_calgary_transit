"use client";

import { useMemo } from "react";
import type { Layer } from "@deck.gl/core";
import { useTransit } from "@/context/TransitContext";
import { useAgent } from "@/context/AgentContext";
import { ControlSidebar } from "@/components/ui/ControlSidebar";
import { ChatDock } from "@/components/agent/ChatDock";
import { AgentPanel } from "@/components/agent/AgentPanel";
import { TransitMap } from "@/components/map/TransitMap";
import { SplitView } from "@/components/map/SplitView";
import {
  createFrequencyLayer,
  createRouteLayer,
  createScenarioDiffLayers,
  createScheduledVehicleLayers,
  createStopLayer,
} from "@/components/map/layers";
import { BASELINE_SCENARIO_ID } from "@/lib/constants";

export function Dashboard() {
  const {
    splitView,
    showStops,
    showLive,
    showFrequency,
    showDiffOverlay,
    routes,
    baselineRoutes,
    stops,
    scheduleVehicles,
    frequency,
    diff,
    activeScenarioId,
    loading,
    highlightedRoute,
    flyTo,
  } = useTransit();

  const { splitActive, mockDiffFeatures } = useAgent();

  const agentSplit = splitActive && mockDiffFeatures.length > 0;
  const scenarioSplit =
    splitView && activeScenarioId !== BASELINE_SCENARIO_ID && !agentSplit;

  const diffFeatures = useMemo(
    () => (agentSplit ? mockDiffFeatures : (diff?.features ?? [])),
    [agentSplit, mockDiffFeatures, diff?.features]
  );

  const baseMapLayers = useMemo(() => {
    const layers: Layer[] = [];

    layers.push(createRouteLayer(routes, { highlightedRoute }));

    if (showStops && stops.length) {
      layers.push(createStopLayer(stops));
    }

    if (showFrequency && frequency) {
      const freqLayer = createFrequencyLayer(frequency);
      if (freqLayer) layers.push(freqLayer);
    }

    if (
      showDiffOverlay &&
      diffFeatures.length &&
      !agentSplit &&
      activeScenarioId !== BASELINE_SCENARIO_ID
    ) {
      layers.push(...createScenarioDiffLayers(diffFeatures, "proposed"));
    }

    return layers;
  }, [
    routes,
    stops,
    showStops,
    showFrequency,
    frequency,
    showDiffOverlay,
    diffFeatures,
    activeScenarioId,
    highlightedRoute,
    agentSplit,
  ]);

  const vehicleLayers = useMemo(() => {
    if (!showLive || !scheduleVehicles.length) return [];
    return createScheduledVehicleLayers(scheduleVehicles);
  }, [showLive, scheduleVehicles]);

  const singleMapLayers = useMemo(
    () => [...baseMapLayers, ...vehicleLayers],
    [baseMapLayers, vehicleLayers]
  );

  const baselineForSplit = baselineRoutes.length ? baselineRoutes : routes;

  return (
    <div
      className="flex h-screen"
      style={{ background: "var(--background)", color: "var(--foreground)" }}
    >
      <div className="relative min-w-0 flex-1">
        {loading && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center backdrop-blur-sm"
            style={{ background: "var(--overlay)" }}
          >
            <div
              className="rounded-xl border px-6 py-4 text-sm"
              style={{
                borderColor: "var(--border)",
                background: "var(--panel-elevated)",
                color: "var(--muted)",
              }}
            >
              Loading Calgary Transit network…
            </div>
          </div>
        )}

        {agentSplit || scenarioSplit ? (
          <SplitView
            baselineRoutes={baselineForSplit}
            scenarioRoutes={routes}
            diffFeatures={diffFeatures}
            showDiffOverlay={showDiffOverlay}
          />
        ) : (
          <TransitMap layers={singleMapLayers} flyTo={flyTo} />
        )}

        <ControlSidebar />
        <ChatDock />
      </div>

      <AgentPanel />
    </div>
  );
}
