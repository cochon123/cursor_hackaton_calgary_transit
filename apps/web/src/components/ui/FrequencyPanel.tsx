"use client";

import { CT_RED } from "@/lib/constants";
import { useTransit } from "@/context/TransitContext";

function formatHour(hour: number): string {
  const h = hour % 24;
  const suffix = h >= 12 ? "PM" : "AM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}

export function FrequencyPanel() {
  const { showFrequency, frequencyHour, setFrequencyHour, frequency } = useTransit();

  if (!showFrequency) return null;

  return (
    <div
      className="border-t px-5 py-4 backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "var(--panel)" }}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
              Service Frequency Heatmap
            </h3>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Average headways across Calgary — red = frequent service
            </p>
          </div>
          <div
            className="rounded-lg border px-3 py-1.5 text-sm font-medium"
            style={{
              borderColor: "var(--border)",
              color: "var(--foreground)",
              background: "var(--surface-subtle)",
            }}
          >
            {formatHour(frequencyHour)}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="w-10 text-xs" style={{ color: "var(--muted-strong)" }}>
            5am
          </span>
          <input
            type="range"
            min={5}
            max={23}
            value={frequencyHour}
            onChange={(e) => setFrequencyHour(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#C8102E]"
            style={{ background: "var(--range-track)", accentColor: CT_RED }}
          />
          <span className="w-10 text-right text-xs" style={{ color: "var(--muted-strong)" }}>
            11pm
          </span>
        </div>

        {frequency && (
          <p className="text-center text-xs" style={{ color: "var(--muted-strong)" }}>
            Showing headway grid for hour {frequency.hour}
            {frequency.grid?.length
              ? ` · ${frequency.grid.length} cells`
              : frequency.cells?.length
                ? ` · ${frequency.cells.length} cells`
                : ""}
          </p>
        )}
      </div>
    </div>
  );
}
