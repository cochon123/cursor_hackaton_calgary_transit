import type { RouteFeature, ScenarioDiffFeature } from "@/lib/types";

/**
 * Mock agent script. Regardless of the user prompt, the demo runs this fixed
 * sequence of 10 "tool calls" over ~45 seconds, then resolves to a fixed result
 * for the canonical prompt: "minimise the amount of time citizens spend waiting
 * for a bus".
 */

export type UiEffect =
  | { kind: "show_buses" }
  | { kind: "show_stops"; value: boolean }
  | { kind: "show_frequency"; hour: number }
  | { kind: "hide_frequency" }
  | { kind: "fly_to"; longitude: number; latitude: number; zoom: number }
  | { kind: "set_speed"; value: number }
  | { kind: "split_view" };

export interface AgentStep {
  /** Tool name shown in the log, monospace. */
  tool: string;
  /** Human-readable status line. */
  detail: string;
  /** Real-time duration of this step in milliseconds. */
  durationMs: number;
  /** Optional UI side-effects fired when the step *starts*. */
  effects?: UiEffect[];
}

export const AGENT_STEPS: AgentStep[] = [
  {
    tool: "load_network",
    detail: "Loading Calgary Transit GTFS network — 1,260 stops, 612 active trips…",
    durationMs: 3000,
    effects: [
      { kind: "show_buses" },
      { kind: "fly_to", longitude: -114.066, latitude: 51.045, zoom: 11.4 },
    ],
  },
  {
    tool: "analyze_headways",
    detail: "Measuring current headways across every stop at the 8 AM peak…",
    durationMs: 5000,
    effects: [{ kind: "show_frequency", hour: 8 }],
  },
  {
    tool: "identify_hotspots",
    detail: "Ranking corridors by passenger wait time — found 5 high-wait hubs.",
    durationMs: 4000,
    effects: [{ kind: "fly_to", longitude: -114.04, latitude: 51.038, zoom: 12.2 }],
  },
  {
    tool: "estimate_demand",
    detail: "Estimating boarding demand by time-of-day from ridership tables…",
    durationMs: 5000,
  },
  {
    tool: "simulate_baseline",
    detail: "Simulating baseline passenger wait times (Monte-Carlo, 5k riders)…",
    durationMs: 4000,
    effects: [
      { kind: "hide_frequency" },
      { kind: "show_stops", value: true },
    ],
  },
  {
    tool: "optimize_frequencies",
    detail: "Solving frequency allocation as an MILP under fleet constraints…",
    durationMs: 6000,
  },
  {
    tool: "reallocate_buses",
    detail: "Reallocating 14 buses from low-demand routes to peak corridors…",
    durationMs: 5000,
    effects: [{ kind: "set_speed", value: 2 }],
  },
  {
    tool: "validate_constraints",
    detail: "Validating layover, depot, and operator shift constraints…",
    durationMs: 4000,
  },
  {
    tool: "simulate_proposed",
    detail: "Re-simulating wait times under the proposed schedule…",
    durationMs: 5000,
    effects: [{ kind: "show_stops", value: false }],
  },
  {
    tool: "compute_diff",
    detail: "Computing before/after metrics and rendering split view…",
    durationMs: 4000,
    effects: [{ kind: "set_speed", value: 1 }, { kind: "split_view" }],
  },
];

export const TOTAL_DURATION_MS = AGENT_STEPS.reduce((s, step) => s + step.durationMs, 0);

export interface StationWait {
  station: string;
  before: number; // avg wait minutes
  after: number;
}

export interface AffectedMetric {
  label: string;
  before: string;
  after: string;
  /** signed percent change for color/arrow; positive == value went up */
  deltaPct: number;
  /** whether an increase is good (true) or bad (false) for this metric */
  higherIsBetter: boolean;
}

export interface AgentResult {
  headline: {
    label: string;
    before: string;
    after: string;
    deltaPct: number; // negative == reduction
    unit: string;
  };
  stations: StationWait[];
  affected: AffectedMetric[];
  summary: string;
}

export const MOCK_RESULT: AgentResult = {
  headline: {
    label: "Average wait time",
    before: "9.2",
    after: "7.8",
    deltaPct: -15.2,
    unit: "min",
  },
  stations: [
    { station: "Saddletowne", before: 14.8, after: 10.1 },
    { station: "Marlborough", before: 13.2, after: 9.6 },
    { station: "Chinook", before: 11.4, after: 8.1 },
    { station: "Brentwood", before: 8.7, after: 7.2 },
    { station: "4 St SW", before: 6.5, after: 5.4 },
  ],
  affected: [
    {
      label: "On-time performance",
      before: "82%",
      after: "88%",
      deltaPct: 7.3,
      higherIsBetter: true,
    },
    {
      label: "Peak crowding",
      before: "1.00x",
      after: "0.92x",
      deltaPct: -8,
      higherIsBetter: false,
    },
    {
      label: "Avg transfer time",
      before: "24 min",
      after: "21 min",
      deltaPct: -12.5,
      higherIsBetter: false,
    },
    {
      label: "Operating cost",
      before: "$1.00M",
      after: "$1.02M",
      deltaPct: 2.1,
      higherIsBetter: false,
    },
    {
      label: "Buses in service",
      before: "612",
      after: "612",
      deltaPct: 0,
      higherIsBetter: true,
    },
  ],
  summary:
    "I rebalanced service toward the corridors where riders lose the most time. " +
    "After measuring 8 AM headways network-wide, I found five hubs — led by Saddletowne and Marlborough — " +
    "carrying long waits relative to their demand. I solved a frequency-allocation model that reallocates " +
    "14 buses from over-served, low-demand routes onto those peak corridors, without adding a single vehicle " +
    "to the fleet. The result is a 15.2% drop in average wait time (9.2 → 7.8 min) and a 6-point gain in " +
    "on-time performance. Peak crowding eases 8% and transfers shorten by 3 minutes. The only trade-off is a " +
    "2.1% rise in operating cost from longer revenue hours on the boosted corridors — well within budget for " +
    "the wait-time gains delivered.",
};

/**
 * Synthesize "improved corridor" diff features from real route geometry so the
 * proposed side of the split view highlights the boosted routes in green.
 */
export function synthesizeImprovedDiff(routes: RouteFeature[]): ScenarioDiffFeature[] {
  const withGeometry = routes.filter(
    (r) => r.geometry && r.geometry.type === "LineString"
  );
  // Pick a spread of routes to highlight as "frequency boosted".
  const picked = withGeometry
    .filter((_, i) => i % Math.max(1, Math.floor(withGeometry.length / 9)) === 0)
    .slice(0, 9);

  return picked.map((r) => ({
    type: "Feature" as const,
    geometry: r.geometry as GeoJSON.LineString,
    properties: {
      route_id: r.properties.route_id,
      route_short_name: r.properties.route_short_name,
      change_type: "modified" as const,
      frequency_factor: 1.8,
    },
  }));
}
