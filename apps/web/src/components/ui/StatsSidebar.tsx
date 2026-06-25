"use client";

import { CT_RED } from "@/lib/constants";
import { useTransit } from "@/context/TransitContext";

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div
      className="rounded-lg border px-3 py-2.5"
      style={{ borderColor: "var(--border)", background: "var(--surface-subtle)" }}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--muted-strong)" }}>
        {label}
      </p>
      <p
        className="mt-0.5 text-lg font-semibold tabular-nums"
        style={{ color: accent ? CT_RED : "var(--foreground)" }}
      >
        {value}
      </p>
    </div>
  );
}

export function StatsSidebar() {
  const { summary, vehicles, showLive, simTimeLabel, scheduleTripCount, routes, diff, loading, error } =
    useTransit();

  return (
    <aside
      className="flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-r p-4 backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "var(--panel)" }}
    >
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
          Network Summary
        </h2>
        {loading && !summary && (
          <p className="mt-3 text-sm" style={{ color: "var(--muted-strong)" }}>
            Loading network stats…
          </p>
        )}
        {error && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
            API offline — start backend on port 8000
          </p>
        )}
        {summary && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <StatCard label="Routes" value={summary.route_count} accent />
            <StatCard label="Unique" value={summary.unique_route_names ?? "—"} />
            <StatCard label="Stops" value={summary.stop_count.toLocaleString()} />
            <StatCard label="Trips" value={summary.trip_count?.toLocaleString() ?? "—"} />
            {summary.total_km !== undefined && (
              <StatCard label="Total km" value={summary.total_km.toFixed(0)} />
            )}
          </div>
        )}
      </div>

      <div
        className="rounded-xl border p-3"
        style={{ borderColor: "var(--border)", background: "var(--surface-subtle)" }}
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
          Schedule Simulation
        </h3>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
            {showLive ? vehicles.length : "—"}
          </span>
          <span className="text-xs" style={{ color: "var(--muted-strong)" }}>
            buses on map
          </span>
        </div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted-strong)" }}>
          {showLive ? `Sim time ${simTimeLabel} · ${scheduleTripCount.toLocaleString()} weekday trips` : `${routes.length} route shapes loaded`}
        </p>
      </div>

      {diff?.stats && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Scenario Diff
          </h3>
          <ul className="mt-2 space-y-1 text-xs" style={{ color: "var(--foreground)" }}>
            {diff.stats.routes_modified !== undefined && (
              <li>Modified routes: {diff.stats.routes_modified}</li>
            )}
            {diff.stats.routes_added !== undefined && (
              <li>Added routes: {diff.stats.routes_added}</li>
            )}
            {diff.stats.routes_removed !== undefined && (
              <li>Removed routes: {diff.stats.routes_removed}</li>
            )}
            {diff.stats.trips_delta !== undefined && (
              <li className="font-medium text-emerald-600 dark:text-emerald-300">
                Trips delta: {diff.stats.trips_delta > 0 ? "+" : ""}
                {diff.stats.trips_delta}/day
              </li>
            )}
          </ul>
        </div>
      )}
    </aside>
  );
}
