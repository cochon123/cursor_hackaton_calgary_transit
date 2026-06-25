"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  fetchFrequency,
  fetchNetworkSummary,
  fetchRoutes,
  fetchScenarioDiff,
  fetchScenarios,
  fetchStops,
} from "@/lib/api";
import { BASELINE_SCENARIO_ID } from "@/lib/constants";
import { useScheduleSimulation } from "@/hooks/useScheduleSimulation";
import { useWebSocket } from "@/hooks/useWebSocket";
import type {
  FrequencyResponse,
  LayerName,
  NetworkSummary,
  RouteFeature,
  Scenario,
  ScenarioDiff,
  StopFeature,
  Vehicle,
  WSEvent,
} from "@/lib/types";
import type { SimVehicle } from "@/lib/schedule";

interface TransitContextValue {
  connected: boolean;
  loading: boolean;
  error: string | null;
  scenarios: Scenario[];
  activeScenarioId: string;
  setActiveScenarioId: (id: string) => void;
  showStops: boolean;
  setShowStops: (value: boolean) => void;
  showLive: boolean;
  setShowLive: (value: boolean) => void;
  showFrequency: boolean;
  setShowFrequency: (value: boolean) => void;
  splitView: boolean;
  setSplitView: (value: boolean) => void;
  showDiffOverlay: boolean;
  setShowDiffOverlay: (value: boolean) => void;
  frequencyHour: number;
  setFrequencyHour: (hour: number) => void;
  routes: RouteFeature[];
  baselineRoutes: RouteFeature[];
  stops: StopFeature[];
  vehicles: Vehicle[];
  scheduleVehicles: SimVehicle[];
  scheduleLoading: boolean;
  scheduleError: string | null;
  simTimeLabel: string;
  scheduleTripCount: number;
  schedulePlaying: boolean;
  pauseSchedule: () => void;
  playSchedule: () => void;
  resetSchedule: () => void;
  speed: number;
  setSpeed: (value: number) => void;
  frequency: FrequencyResponse | null;
  diff: ScenarioDiff | null;
  summary: NetworkSummary | null;
  highlightedRoute: string | null;
  setHighlightedRoute: (value: string | null) => void;
  flyTo: { longitude: number; latitude: number; zoom: number } | null;
  setFlyTo: (value: { longitude: number; latitude: number; zoom: number } | null) => void;
  agentNotice: string | null;
  setAgentNotice: (value: string | null) => void;
  refreshLayers: (layers?: LayerName[]) => Promise<void>;
}

const TransitContext = createContext<TransitContextValue | null>(null);

export function TransitProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState(BASELINE_SCENARIO_ID);
  const [showStops, setShowStops] = useState(false);
  const [showLive, setShowLive] = useState(true);
  const [showFrequency, setShowFrequency] = useState(false);
  const [splitView, setSplitView] = useState(false);
  const [showDiffOverlay, setShowDiffOverlay] = useState(true);
  const [frequencyHour, setFrequencyHour] = useState(7);
  const [speed, setSpeed] = useState(1);

  const [routes, setRoutes] = useState<RouteFeature[]>([]);
  const [baselineRoutes, setBaselineRoutes] = useState<RouteFeature[]>([]);
  const [stops, setStops] = useState<StopFeature[]>([]);
  const schedule = useScheduleSimulation(showLive, speed);
  const vehicles = useMemo<Vehicle[]>(
    () =>
      schedule.vehicles.map((v) => ({
        id: v.id,
        route_id: v.route_id,
        route_short_name: v.route_short_name,
        latitude: v.latitude,
        longitude: v.longitude,
        bearing: v.bearing,
      })),
    [schedule.vehicles]
  );
  const [frequency, setFrequency] = useState<FrequencyResponse | null>(null);
  const [diff, setDiff] = useState<ScenarioDiff | null>(null);
  const [summary, setSummary] = useState<NetworkSummary | null>(null);
  const [highlightedRoute, setHighlightedRoute] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<{ longitude: number; latitude: number; zoom: number } | null>(
    null
  );
  const [agentNotice, setAgentNotice] = useState<string | null>(null);
  const refreshLock = useRef<Promise<void> | null>(null);

  const refreshLayers = useCallback(
    async (layers?: LayerName[]) => {
      if (refreshLock.current) {
        await refreshLock.current;
      }

      const run = async () => {
      const all = !layers?.length;
      const wants = (name: LayerName) => all || layers!.includes(name);

      try {
        setError(null);

        if (wants("routes")) {
          const scenarioParam =
            activeScenarioId === BASELINE_SCENARIO_ID ? undefined : activeScenarioId;
          const [currentRoutes, baseRoutes] = await Promise.all([
            fetchRoutes(scenarioParam),
            splitView || activeScenarioId !== BASELINE_SCENARIO_ID
              ? fetchRoutes(undefined)
              : Promise.resolve([] as RouteFeature[]),
          ]);
          setRoutes(currentRoutes);
          if (baseRoutes.length) setBaselineRoutes(baseRoutes);
        }

        if (wants("stops") && showStops) {
          const scenarioParam =
            activeScenarioId === BASELINE_SCENARIO_ID ? undefined : activeScenarioId;
          setStops(await fetchStops(scenarioParam));
        }

        if (wants("vehicles")) {
          // Scheduled vehicles are driven client-side from GTFS bundle.
        }

        if (wants("frequency")) {
          setFrequency(await fetchFrequency(frequencyHour));
        }

        if (wants("diff") && activeScenarioId !== BASELINE_SCENARIO_ID) {
          setDiff(await fetchScenarioDiff(activeScenarioId));
        } else if (wants("diff")) {
          setDiff(null);
        }

        setSummary(
          await fetchNetworkSummary(
            activeScenarioId === BASELINE_SCENARIO_ID ? undefined : activeScenarioId
          )
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load transit data");
      }
      };

      refreshLock.current = run();
      try {
        await refreshLock.current;
      } finally {
        refreshLock.current = null;
      }
    },
    [activeScenarioId, frequencyHour, showFrequency, showLive, showStops, splitView]
  );

  const handleWsEvent = useCallback(
    (event: WSEvent) => {
      if (event.type === "LAYER_REFRESH") {
        void refreshLayers(event.layers);
      }
      if (event.type === "SCENARIO_UPDATED") {
        void fetchScenarios().then(setScenarios);
        setActiveScenarioId(event.scenario_id);
        if (event.action === "patched" || event.action === "deleted") {
          setSplitView(true);
          void refreshLayers(["routes", "diff"]);
        }
        if (event.action === "created") {
          setActiveScenarioId(event.scenario_id);
          setAgentNotice("Agent created scenario — apply a patch to see split view");
        }
      }
      if (event.type === "UI_COMMAND") {
        if (event.action === "focus_route") {
          setHighlightedRoute(event.route ?? null);
          setAgentNotice(`Agent focused Route ${event.route ?? ""}`);
          if (event.bounds) {
            setFlyTo({
              longitude: event.bounds.center_lon,
              latitude: event.bounds.center_lat,
              zoom: 12,
            });
          }
          void refreshLayers(["routes"]);
        }
        if (event.action === "show_frequency") {
          const hour = event.hour ?? 7;
          setShowFrequency(true);
          setFrequencyHour(hour);
          setAgentNotice(`Agent opened frequency heatmap @ ${hour}:00`);
          void fetchFrequency(hour)
            .then(setFrequency)
            .catch(() => setError("Frequency analysis failed — is the API running?"));
        }
        if (event.action === "show_live") {
          setShowLive(true);
          setAgentNotice("Agent enabled scheduled bus simulation");
        }
      }
    },
    [refreshLayers]
  );

  const { connected } = useWebSocket({ onEvent: handleWsEvent });

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const list = await fetchScenarios();
        setScenarios(list);
        await refreshLayers(["routes", "frequency", "diff"]);
      } finally {
        setLoading(false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void refreshLayers(["routes", "stops", "diff"]);
  }, [activeScenarioId, showStops, splitView, refreshLayers]);

  useEffect(() => {
    if (schedule.error) {
      setError(schedule.error);
    }
  }, [schedule.error]);

  useEffect(() => {
    if (!showFrequency) return;
    void refreshLayers(["frequency"]);
  }, [showFrequency, frequencyHour, refreshLayers]);

  const value = useMemo<TransitContextValue>(
    () => ({
      connected,
      loading,
      error,
      scenarios,
      activeScenarioId,
      setActiveScenarioId,
      showStops,
      setShowStops,
      showLive,
      setShowLive,
      showFrequency,
      setShowFrequency,
      splitView,
      setSplitView,
      showDiffOverlay,
      setShowDiffOverlay,
      frequencyHour,
      setFrequencyHour,
      routes,
      baselineRoutes,
      stops,
      vehicles,
      scheduleVehicles: schedule.vehicles,
      scheduleLoading: schedule.loading,
      scheduleError: schedule.error,
      simTimeLabel: schedule.simTimeLabel,
      scheduleTripCount: schedule.tripCount,
      schedulePlaying: schedule.isPlaying,
      pauseSchedule: schedule.pause,
      playSchedule: schedule.play,
      resetSchedule: schedule.reset,
      speed,
      setSpeed,
      frequency,
      diff,
      summary,
      highlightedRoute,
      setHighlightedRoute,
      flyTo,
      setFlyTo,
      agentNotice,
      setAgentNotice,
      refreshLayers,
    }),
    [
      connected,
      loading,
      error,
      scenarios,
      activeScenarioId,
      showStops,
      showLive,
      showFrequency,
      splitView,
      showDiffOverlay,
      frequencyHour,
      routes,
      baselineRoutes,
      stops,
      vehicles,
      schedule.vehicles,
      schedule.loading,
      schedule.error,
      schedule.simTimeLabel,
      schedule.tripCount,
      schedule.isPlaying,
      schedule.pause,
      schedule.play,
      schedule.reset,
      speed,
      frequency,
      diff,
      summary,
      highlightedRoute,
      flyTo,
      agentNotice,
      refreshLayers,
    ]
  );

  return <TransitContext.Provider value={value}>{children}</TransitContext.Provider>;
}

export function useTransit() {
  const ctx = useContext(TransitContext);
  if (!ctx) throw new Error("useTransit must be used within TransitProvider");
  return ctx;
}
