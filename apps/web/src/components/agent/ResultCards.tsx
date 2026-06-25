"use client";

import { CT_RED } from "@/lib/constants";
import type { AffectedMetric, AgentResult, StationWait } from "@/lib/mockAgent";

const GOOD = "#22C55E";
const BAD = "#F59E0B";

function Arrow({ up }: { up: boolean }) {
  return <span className="text-[10px]">{up ? "▲" : "▼"}</span>;
}

/** Big headline metric: the thing that went down. */
export function HeadlineCard({ result }: { result: AgentResult }) {
  const { headline } = result;
  return (
    <div
      className="overflow-hidden rounded-2xl border p-4"
      style={{
        borderColor: "rgba(34,197,94,0.35)",
        background:
          "linear-gradient(135deg, rgba(34,197,94,0.14), rgba(34,197,94,0.02))",
      }}
    >
      <p
        className="text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--muted-strong)" }}
      >
        {headline.label}
      </p>
      <div className="mt-1 flex items-end gap-3">
        <span className="text-4xl font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
          {headline.after}
          <span className="ml-1 text-lg font-medium" style={{ color: "var(--muted)" }}>
            {headline.unit}
          </span>
        </span>
        <span
          className="mb-1 flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold"
          style={{ background: "rgba(34,197,94,0.18)", color: GOOD }}
        >
          <Arrow up={false} />
          {Math.abs(headline.deltaPct).toFixed(1)}%
        </span>
      </div>
      <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
        Down from{" "}
        <span className="font-medium tabular-nums line-through" style={{ color: "var(--muted-strong)" }}>
          {headline.before} {headline.unit}
        </span>{" "}
        per rider, network-wide.
      </p>
    </div>
  );
}

/** Side-effects on other metrics. */
export function AffectedMetricsCard({ metrics }: { metrics: AffectedMetric[] }) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--border)", background: "var(--surface-subtle)" }}
    >
      <p
        className="mb-3 text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--muted-strong)" }}
      >
        How other metrics are affected
      </p>
      <ul className="space-y-2.5">
        {metrics.map((m) => {
          const up = m.deltaPct > 0;
          const neutral = m.deltaPct === 0;
          const isGood = neutral ? null : up === m.higherIsBetter;
          const color = neutral ? "var(--muted)" : isGood ? GOOD : BAD;
          return (
            <li key={m.label} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm" style={{ color: "var(--foreground)" }}>
                  {m.label}
                </p>
                <p className="text-[11px] tabular-nums" style={{ color: "var(--muted-strong)" }}>
                  {m.before} → {m.after}
                </p>
              </div>
              <span
                className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold tabular-nums"
                style={{ background: `${color}1f`, color }}
              >
                {!neutral && <Arrow up={up} />}
                {neutral ? "no change" : `${up ? "+" : ""}${m.deltaPct.toFixed(1)}%`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Grouped before/after bar chart for 5 stations. */
export function WaitTimeChart({ stations }: { stations: StationWait[] }) {
  const max = Math.max(...stations.flatMap((s) => [s.before, s.after])) * 1.1;
  const W = 320;
  const H = 180;
  const padL = 8;
  const padR = 8;
  const padB = 28;
  const padT = 8;
  const plotW = W - padL - padR;
  const plotH = H - padB - padT;
  const groupW = plotW / stations.length;
  const barW = groupW * 0.32;
  const gap = groupW * 0.06;

  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--border)", background: "var(--surface-subtle)" }}
    >
      <div className="mb-1 flex items-center justify-between">
        <p
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--muted-strong)" }}
        >
          Avg wait at top-5 hubs (min)
        </p>
      </div>
      <div className="mb-3 flex items-center gap-4 text-[11px]" style={{ color: "var(--muted)" }}>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#64748b" }} /> Before
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CT_RED }} /> After
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={padL}
            x2={W - padR}
            y1={padT + plotH * (1 - f)}
            y2={padT + plotH * (1 - f)}
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}
        {stations.map((s, i) => {
          const gx = padL + i * groupW;
          const beforeH = (s.before / max) * plotH;
          const afterH = (s.after / max) * plotH;
          const cx = gx + groupW / 2;
          return (
            <g key={s.station}>
              <rect
                x={cx - barW - gap / 2}
                y={padT + plotH - beforeH}
                width={barW}
                height={beforeH}
                rx={3}
                fill="#64748b"
              />
              <rect
                x={cx + gap / 2}
                y={padT + plotH - afterH}
                width={barW}
                height={afterH}
                rx={3}
                fill={CT_RED}
              />
              <text
                x={cx - barW - gap / 2 + barW / 2}
                y={padT + plotH - beforeH - 3}
                textAnchor="middle"
                fontSize={8}
                fill="var(--muted)"
              >
                {s.before}
              </text>
              <text
                x={cx + gap / 2 + barW / 2}
                y={padT + plotH - afterH - 3}
                textAnchor="middle"
                fontSize={8}
                fill={CT_RED}
                fontWeight={700}
              >
                {s.after}
              </text>
              <text
                x={cx}
                y={H - 16}
                textAnchor="middle"
                fontSize={8.5}
                fill="var(--muted)"
              >
                {s.station.length > 11 ? `${s.station.slice(0, 10)}…` : s.station}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Agent narrative summary shown after the result cards. */
export function SummaryCard({ text }: { text: string }) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--border)", background: "var(--surface-subtle)" }}
    >
      <p
        className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--muted-strong)" }}
      >
        Summary
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "var(--foreground)" }}>
        {text}
      </p>
    </div>
  );
}
