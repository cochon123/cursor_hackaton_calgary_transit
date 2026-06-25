"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTransit } from "@/context/TransitContext";
import {
  AGENT_STEPS,
  MOCK_RESULT,
  TOTAL_DURATION_MS,
  synthesizeImprovedDiff,
  type AgentResult,
  type AgentStep,
  type UiEffect,
} from "@/lib/mockAgent";
import type { ScenarioDiffFeature } from "@/lib/types";

export type AgentPhase = "idle" | "running" | "done";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface ToolEvent {
  id: string;
  tool: string;
  detail: string;
  status: "running" | "done";
}

interface AgentContextValue {
  phase: AgentPhase;
  messages: ChatMessage[];
  toolEvents: ToolEvent[];
  result: AgentResult | null;
  progress: number; // 0..1
  splitActive: boolean;
  mockDiffFeatures: ScenarioDiffFeature[];
  runAgent: (prompt: string) => void;
  reset: () => void;
}

const AgentContext = createContext<AgentContextValue | null>(null);

let idCounter = 0;
const nextId = () => `m${Date.now()}-${idCounter++}`;

export function AgentProvider({ children }: { children: ReactNode }) {
  const transit = useTransit();
  const {
    setShowLive,
    setShowStops,
    setShowFrequency,
    setFrequencyHour,
    setSpeed,
    setFlyTo,
    setSplitView,
    setShowDiffOverlay,
    routes,
  } = transit;

  const [phase, setPhase] = useState<AgentPhase>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [toolEvents, setToolEvents] = useState<ToolEvent[]>([]);
  const [result, setResult] = useState<AgentResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [splitActive, setSplitActive] = useState(false);
  const [mockDiffFeatures, setMockDiffFeatures] = useState<ScenarioDiffFeature[]>([]);

  const runToken = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  }, []);

  const applyEffect = useCallback(
    (effect: UiEffect) => {
      switch (effect.kind) {
        case "show_buses":
          setShowLive(true);
          break;
        case "show_stops":
          setShowStops(effect.value);
          break;
        case "show_frequency":
          setShowFrequency(true);
          setFrequencyHour(effect.hour);
          break;
        case "hide_frequency":
          setShowFrequency(false);
          break;
        case "fly_to":
          setFlyTo({
            longitude: effect.longitude,
            latitude: effect.latitude,
            zoom: effect.zoom,
          });
          break;
        case "set_speed":
          setSpeed(effect.value);
          break;
        case "split_view":
          setShowDiffOverlay(true);
          setSplitActive(true);
          setSplitView(true);
          break;
      }
    },
    [
      setShowLive,
      setShowStops,
      setShowFrequency,
      setFrequencyHour,
      setFlyTo,
      setSpeed,
      setShowDiffOverlay,
      setSplitView,
    ]
  );

  const reset = useCallback(() => {
    runToken.current += 1;
    clearTimers();
    setPhase("idle");
    setMessages([]);
    setToolEvents([]);
    setResult(null);
    setProgress(0);
    setSplitActive(false);
    setSplitView(false);
    setShowFrequency(false);
    setShowStops(false);
    setSpeed(1);
  }, [clearTimers, setSplitView, setShowFrequency, setShowStops, setSpeed]);

  const runAgent = useCallback(
    (prompt: string) => {
      clearTimers();
      const token = ++runToken.current;

      setPhase("running");
      setProgress(0);
      setSplitActive(false);
      setResult(null);
      setToolEvents([]);

      const newTurn = [
        { id: nextId(), role: "user" as const, text: prompt },
        {
          id: nextId(),
          role: "assistant" as const,
          text: "On it — analyzing the network and optimizing for rider wait time. Watch the map.",
        },
      ];
      setMessages((prev) => (prev.length > 0 ? [...prev, ...newTurn] : newTurn));

      // Precompute the improved-corridor overlay from current routes.
      setMockDiffFeatures(synthesizeImprovedDiff(routes));

      let elapsed = 0;
      const schedule = (fn: () => void, at: number) => {
        timers.current.push(
          setTimeout(() => {
            if (runToken.current !== token) return;
            fn();
          }, at)
        );
      };

      AGENT_STEPS.forEach((step: AgentStep) => {
        const startAt = elapsed;
        const endAt = elapsed + step.durationMs;
        const eventId = nextId();

        // Step starts: push running event + fire effects.
        schedule(() => {
          setToolEvents((prev) => [
            ...prev,
            { id: eventId, tool: step.tool, detail: step.detail, status: "running" },
          ]);
          step.effects?.forEach(applyEffect);
        }, startAt);

        // Step ends: mark done + advance progress.
        schedule(() => {
          setToolEvents((prev) =>
            prev.map((e) => (e.id === eventId ? { ...e, status: "done" } : e))
          );
          setProgress(Math.min(1, endAt / TOTAL_DURATION_MS));
        }, endAt);

        elapsed = endAt;
      });

      // Final result.
      schedule(() => {
        setResult(MOCK_RESULT);
        setPhase("done");
        setProgress(1);
      }, elapsed + 200);
    },
    [applyEffect, clearTimers, routes]
  );

  const value = useMemo<AgentContextValue>(
    () => ({
      phase,
      messages,
      toolEvents,
      result,
      progress,
      splitActive,
      mockDiffFeatures,
      runAgent,
      reset,
    }),
    [phase, messages, toolEvents, result, progress, splitActive, mockDiffFeatures, runAgent, reset]
  );

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}

export function useAgent() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error("useAgent must be used within AgentProvider");
  return ctx;
}
