"use client";

import { useState } from "react";
import { CT_RED } from "@/lib/constants";
import { useTheme } from "@/context/ThemeContext";
import { useTransit } from "@/context/TransitContext";
import { useAgent } from "@/context/AgentContext";

function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:opacity-90">
      <span className="text-sm" style={{ color: "var(--foreground)" }}>
        {label}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border bg-transparent accent-[#C8102E]"
        style={{ borderColor: "var(--border)" }}
      />
    </label>
  );
}

export function ControlSidebar() {
  const [open, setOpen] = useState(true);
  const { theme, toggleTheme } = useTheme();
  const { phase } = useAgent();
  const {
    showStops,
    setShowStops,
    showLive,
    setShowLive,
    showFrequency,
    setShowFrequency,
    schedulePlaying,
    pauseSchedule,
    playSchedule,
    speed,
    setSpeed,
    simTimeLabel,
    scheduleVehicles,
    frequencyHour,
    setFrequencyHour,
  } = useTransit();

  const pauseAll = () => {
    if (schedulePlaying) pauseSchedule();
    else playSchedule();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="absolute left-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          background: "var(--panel-overlay)",
          color: "var(--foreground)",
        }}
        title="Open controls"
      >
        ☰
      </button>
    );
  }

  return (
    <aside
      className="absolute left-3 top-3 z-20 w-56 overflow-hidden rounded-2xl border backdrop-blur-xl"
      style={{
        borderColor: "var(--border)",
        background: "var(--panel-overlay)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
      }}
    >
      <div
        className="flex items-center justify-between border-b px-3 py-2.5"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold text-white"
            style={{ backgroundColor: CT_RED }}
          >
            CT
          </div>
          <span className="text-xs font-semibold" style={{ color: "var(--foreground)" }}>
            Controls
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md px-1.5 py-0.5 text-xs"
          style={{ color: "var(--muted)" }}
          title="Hide sidebar"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4 p-3">
        <section>
          <p
            className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--muted-strong)" }}
          >
            Simulation
          </p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={pauseAll}
              className="w-full rounded-lg border px-3 py-2 text-xs font-medium"
              style={{
                borderColor: "var(--border)",
                background: "var(--surface-subtle)",
                color: "var(--foreground)",
              }}
            >
              {schedulePlaying ? "Pause all buses" : "Resume buses"}
            </button>
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span style={{ color: "var(--muted)" }}>Speed</span>
                <span className="font-mono tabular-nums" style={{ color: "var(--foreground)" }}>
                  {speed}x
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={4}
                step={0.25}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#C8102E]"
                style={{ background: "var(--range-track)" }}
              />
            </div>
            {showLive && (
              <p className="text-[10px] tabular-nums" style={{ color: "var(--muted-strong)" }}>
                {simTimeLabel} · {scheduleVehicles.length} buses
              </p>
            )}
          </div>
        </section>

        <section>
          <p
            className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--muted-strong)" }}
          >
            Map layers
          </p>
          <div className="space-y-0.5">
            <Toggle label="Buses" checked={showLive} onChange={setShowLive} />
            <Toggle label="Stops" checked={showStops} onChange={setShowStops} />
            <Toggle
              label="Frequency heatmap"
              checked={showFrequency}
              onChange={setShowFrequency}
            />
          </div>
          {showFrequency && (
            <div className="mt-2">
              <input
                type="range"
                min={5}
                max={23}
                value={frequencyHour}
                onChange={(e) => setFrequencyHour(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#C8102E]"
                style={{ background: "var(--range-track)" }}
              />
              <p className="mt-1 text-center text-[10px]" style={{ color: "var(--muted-strong)" }}>
                Hour {frequencyHour}:00
              </p>
            </div>
          )}
        </section>

        <section>
          <p
            className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--muted-strong)" }}
          >
            Appearance
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full rounded-lg border px-3 py-2 text-xs font-medium"
            style={{
              borderColor: "var(--border)",
              background: "var(--surface-subtle)",
              color: "var(--foreground)",
            }}
          >
            {theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          </button>
        </section>

        {phase === "done" && (
          <p className="text-[10px] leading-relaxed" style={{ color: "var(--muted-strong)" }}>
            Split view is active — compare baseline vs proposed on the map.
          </p>
        )}
      </div>
    </aside>
  );
}
