"use client";

import { useTransit } from "@/context/TransitContext";

export function LayerControls() {
  const {
    showStops,
    setShowStops,
    showLive,
    setShowLive,
    showFrequency,
    setShowFrequency,
    refreshLayers,
  } = useTransit();

  return (
    <div
      className="rounded-xl border p-4 backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "var(--panel-overlay)" }}
    >
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
        Map Layers
      </h2>
      <div className="space-y-2">
        <LayerToggle label="Route network" checked disabled hint="Always on" />
        <LayerToggle label="Bus stops" checked={showStops} onChange={(v) => setShowStops(v)} />
        <LayerToggle label="Scheduled buses" checked={showLive} onChange={(v) => setShowLive(v)} />
        <LayerToggle label="Frequency heatmap" checked={showFrequency} onChange={(v) => setShowFrequency(v)} />
      </div>
      <button
        type="button"
        onClick={() => void refreshLayers()}
        className="mt-4 w-full rounded-lg border px-3 py-2 text-xs font-medium transition"
        style={{
          borderColor: "var(--border)",
          background: "var(--surface-subtle)",
          color: "var(--foreground)",
        }}
      >
        Refresh all layers
      </button>
    </div>
  );
}

function LayerToggle({
  label,
  checked,
  onChange,
  disabled,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:opacity-90">
      <span className="text-sm" style={{ color: "var(--foreground)" }}>
        {label}
      </span>
      {hint ? (
        <span className="text-[10px]" style={{ color: "var(--muted-strong)" }}>
          {hint}
        </span>
      ) : (
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          className="h-4 w-4 rounded border bg-transparent accent-[#C8102E]"
          style={{ borderColor: "var(--border)" }}
        />
      )}
    </label>
  );
}
