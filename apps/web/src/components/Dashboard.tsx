"use client";

import { useMemo } from "react";
import type { Layer } from "@deck.gl/core";
import { useTransit } from "@/context/TransitContext";
import { Header } from "@/components/ui/Header";
import { StatsSidebar } from "@/components/ui/StatsSidebar";
import { ScenarioSwitcher } from "@/components/ui/ScenarioSwitcher";
import { LayerControls } from "@/components/ui/LayerControls";
import { FrequencyPanel } from "@/components/ui/FrequencyPanel";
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
    scheduleLoading,
    simTimeLabel,
    schedulePlaying,
    pauseSchedule,
    playSchedule,
    resetSchedule,
    frequency,
    diff,
    activeScenarioId,
    loading,
    highlightedRoute,
    flyTo,
    agentNotice,
  } = useTransit();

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
      diff?.features?.length &&
      activeScenarioId !== BASELINE_SCENARIO_ID
    ) {
      layers.push(...createScenarioDiffLayers(diff.features, "proposed"));
    }

    return layers;
  }, [
    routes,
    stops,
    showStops,
    showFrequency,
    frequency,
    showDiffOverlay,
    diff,
    activeScenarioId,
    highlightedRoute,
  ]);

  const vehicleLayers = useMemo(() => {
    if (!showLive || !scheduleVehicles.length) return [];
    return createScheduledVehicleLayers(scheduleVehicles);
  }, [showLive, scheduleVehicles]);

  const singleMapLayers = useMemo(
    () => [...baseMapLayers, ...vehicleLayers],
    [baseMapLayers, vehicleLayers]
  );

  const diffFeatures = diff?.features ?? [];

  return (
    <div className="flex h-screen flex-col" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <Header />

      <div className="flex min-h-0 flex-1">
        <StatsSidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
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

            {splitView && activeScenarioId !== BASELINE_SCENARIO_ID ? (
              <SplitView
                baselineRoutes={baselineRoutes.length ? baselineRoutes : routes}
                scenarioRoutes={routes}
                diffFeatures={diffFeatures}
                showDiffOverlay={showDiffOverlay}
              />
            ) : (
              <TransitMap layers={singleMapLayers} flyTo={flyTo} />
            )}

            {showLive && (
              <div
                className="absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs backdrop-blur-md"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--panel-overlay)",
                  color: "var(--foreground)",
                }}
              >
                <span className="font-mono text-sm font-semibold tabular-nums">{simTimeLabel}</span>
                <span style={{ color: "var(--muted)" }}>
                  {scheduleLoading ? "Loading schedule…" : `${scheduleVehicles.length} buses`}
                </span>
                <span style={{ color: "var(--muted-strong)" }}>3 min/s</span>
                <button
                  type="button"
                  onClick={schedulePlaying ? pauseSchedule : playSchedule}
                  className="rounded border px-2 py-0.5"
                  style={{ borderColor: "var(--border)" }}
                >
                  {schedulePlaying ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={resetSchedule}
                  className="rounded border px-2 py-0.5"
                  style={{ borderColor: "var(--border)" }}
                >
                  Reset
                </button>
              </div>
            )}

            {agentNotice && (
              <div
                className="absolute bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-lg border px-4 py-2 text-sm shadow-lg backdrop-blur-md"
                style={{
                  borderColor: "rgba(200, 16, 46, 0.4)",
                  background: "var(--toast-bg)",
                  color: "var(--foreground)",
                }}
              >
                {agentNotice}
              </div>
            )}

            <div className="absolute right-4 top-4 z-10 w-64 space-y-3">
              <ScenarioSwitcher />
              <LayerControls />
            </div>
          </div>

          <FrequencyPanel />
        </div>
      </div>
    </div>
  );
}
