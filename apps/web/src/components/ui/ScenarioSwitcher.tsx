"use client";

import { BASELINE_SCENARIO_ID } from "@/lib/constants";
import { useTransit } from "@/context/TransitContext";

export function ScenarioSwitcher() {
  const { scenarios, activeScenarioId, setActiveScenarioId, setSplitView } = useTransit();

  const options = [
    { id: BASELINE_SCENARIO_ID, name: "Baseline (current network)" },
    ...scenarios.filter((s) => s.id !== BASELINE_SCENARIO_ID),
  ];

  return (
    <div
      className="rounded-xl border p-4 backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "var(--panel-overlay)" }}
    >
      <label
        htmlFor="scenario-select"
        className="mb-2 block text-xs font-semibold uppercase tracking-wider"
        style={{ color: "var(--muted)" }}
      >
        Scenario
      </label>
      <select
        id="scenario-select"
        value={activeScenarioId}
        onChange={(e) => {
          const id = e.target.value;
          setActiveScenarioId(id);
          if (id !== BASELINE_SCENARIO_ID) setSplitView(true);
        }}
        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
        style={{
          borderColor: "var(--border)",
          background: "var(--panel-elevated)",
          color: "var(--foreground)",
        }}
      >
        {options.map((scenario) => (
          <option key={scenario.id} value={scenario.id}>
            {scenario.name}
          </option>
        ))}
      </select>
      {activeScenarioId !== BASELINE_SCENARIO_ID && (
        <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
          Agent scenario active — split view recommended
        </p>
      )}
    </div>
  );
}
