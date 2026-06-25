"use client";

import { CT_RED } from "@/lib/constants";
import { useTheme } from "@/context/ThemeContext";
import { useTransit } from "@/context/TransitContext";

export function Header() {
  const { connected, showLive, setShowLive, splitView, setSplitView, showDiffOverlay, setShowDiffOverlay } =
    useTransit();
  const { theme, toggleTheme } = useTheme();

  return (
    <header
      className="flex items-center justify-between border-b px-5 py-3 backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "var(--panel)" }}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
          style={{ backgroundColor: CT_RED }}
        >
          CT
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight" style={{ color: "var(--foreground)" }}>
            Calgary Transit Agent Design Tool
          </h1>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Live network visualization & scenario diff
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ToggleButton active={showLive} onClick={() => setShowLive(!showLive)} label="Live Pulse" accent />
        <ToggleButton
          active={splitView}
          onClick={() => setSplitView(!splitView)}
          label="Split View"
        />
        {splitView && (
          <ToggleButton
            active={showDiffOverlay}
            onClick={() => setShowDiffOverlay(!showDiffOverlay)}
            label="Diff Overlay"
          />
        )}
        <ToggleButton
          active={theme === "light"}
          onClick={toggleTheme}
          label="White mode"
        />
        <div
          className="ml-3 flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
          style={{ borderColor: "var(--border)" }}
        >
          <span
            className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-zinc-500"}`}
          />
          <span style={{ color: "var(--muted)" }}>{connected ? "WS connected" : "WS offline"}</span>
        </div>
      </div>
    </header>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full px-3 py-1.5 text-xs font-medium transition"
      style={
        active && accent
          ? { backgroundColor: CT_RED, color: "#fff", boxShadow: "0 4px 14px rgba(200,16,46,0.35)" }
          : active
            ? { background: "var(--surface-hover)", color: "var(--foreground)" }
            : { background: "var(--surface-subtle)", color: "var(--muted)" }
      }
    >
      {label}
    </button>
  );
}
