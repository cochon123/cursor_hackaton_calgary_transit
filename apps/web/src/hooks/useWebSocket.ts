"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { wsUrl } from "@/lib/api";
import type { WSEvent } from "@/lib/types";

interface UseWebSocketOptions {
  onEvent: (event: WSEvent) => void;
  enabled?: boolean;
}

export function useWebSocket({ onEvent, enabled = true }: UseWebSocketOptions) {
  const [connected, setConnected] = useState(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const connect = useCallback(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const open = () => {
      socket = new WebSocket(wsUrl());

      socket.onopen = () => setConnected(true);

      socket.onmessage = (message) => {
        try {
          const event = JSON.parse(message.data as string) as WSEvent;
          onEventRef.current(event);
        } catch {
          // ignore malformed payloads
        }
      };

      socket.onclose = () => {
        setConnected(false);
        if (!closed) {
          reconnectTimer = setTimeout(open, 3000);
        }
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    open();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
      setConnected(false);
    };
  }, [enabled]);

  useEffect(() => connect(), [connect]);

  return { connected };
}
