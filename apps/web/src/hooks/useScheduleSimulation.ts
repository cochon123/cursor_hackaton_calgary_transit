"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SIM_START_SEC,
  fetchScheduleBundle,
  formatSimTime,
  ScheduleIndex,
  SCHEDULE_SECONDS_PER_REAL_SECOND,
  type SimVehicle,
} from "@/lib/schedule";

const SERVICE_END_SEC = 26 * 3600; // GTFS times can exceed midnight

export interface ScheduleSimulationState {
  loading: boolean;
  error: string | null;
  simTimeSec: number;
  simTimeLabel: string;
  vehicles: SimVehicle[];
  tripCount: number;
  pause: () => void;
  play: () => void;
  isPlaying: boolean;
  reset: () => void;
}

export function useScheduleSimulation(enabled: boolean, speed = 1): ScheduleSimulationState {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simTimeSec, setSimTimeSec] = useState(DEFAULT_SIM_START_SEC);
  const [vehicles, setVehicles] = useState<SimVehicle[]>([]);
  const [tripCount, setTripCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const indexRef = useRef<ScheduleIndex | null>(null);
  const simTimeRef = useRef(DEFAULT_SIM_START_SEC);
  const playingRef = useRef(true);
  const speedRef = useRef(speed);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const updateVehicles = useCallback((t: number) => {
    const index = indexRef.current;
    if (!index) return;
    setVehicles(index.getPositionsAt(t));
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetchScheduleBundle()
      .then((bundle) => {
        if (cancelled) return;
        indexRef.current = new ScheduleIndex(bundle);
        setTripCount(bundle.trips.length);
        updateVehicles(simTimeRef.current);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load schedule");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, updateVehicles]);

  useEffect(() => {
    if (!enabled || !indexRef.current) return;

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      if (playingRef.current) {
        const dt = (now - last) / 1000;
        let next =
          simTimeRef.current + dt * SCHEDULE_SECONDS_PER_REAL_SECOND * speedRef.current;
        if (next > SERVICE_END_SEC) {
          next = DEFAULT_SIM_START_SEC + (next - SERVICE_END_SEC);
          indexRef.current?.rewind();
        }
        simTimeRef.current = next;
        setSimTimeSec(next);
        updateVehicles(next);
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, loading, updateVehicles]);

  const pause = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
  }, []);

  const play = useCallback(() => {
    playingRef.current = true;
    setIsPlaying(true);
  }, []);

  const reset = useCallback(() => {
    simTimeRef.current = DEFAULT_SIM_START_SEC;
    setSimTimeSec(DEFAULT_SIM_START_SEC);
    if (indexRef.current) {
      indexRef.current.rewind();
      updateVehicles(DEFAULT_SIM_START_SEC);
    }
  }, [updateVehicles]);

  return {
    loading,
    error,
    simTimeSec,
    simTimeLabel: formatSimTime(simTimeSec),
    vehicles,
    tripCount,
    pause,
    play,
    isPlaying,
    reset,
  };
}
