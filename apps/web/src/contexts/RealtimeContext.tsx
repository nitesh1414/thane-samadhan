import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export interface RealtimeEvent {
  type: string;
  payload: any;
  timestamp: string;
}

interface RealtimeCtx {
  connected: boolean;
  lastEvent: RealtimeEvent | null;
  subscribe: (listener: (ev: RealtimeEvent) => void) => () => void;
}

const Ctx = createContext<RealtimeCtx>({
  connected: false,
  lastEvent: null,
  subscribe: () => () => {},
});

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
  const listenersRef = useRef<Set<(ev: RealtimeEvent) => void>>(new Set());

  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      try {
        ws = new WebSocket(url);
        ws.onopen = () => {
          setConnected(true);
          ws?.send(JSON.stringify({ type: 'SUBSCRIBE', channels: ['global', 'admin', 'tankers'] }));
        };
        ws.onmessage = (e) => {
          try {
            const ev = JSON.parse(e.data) as RealtimeEvent;
            setLastEvent(ev);
            listenersRef.current.forEach((fn) => fn(ev));
          } catch {
            // ignore
          }
        };
        ws.onclose = () => {
          setConnected(false);
          if (!closed) retryTimer = setTimeout(connect, 3500);
        };
        ws.onerror = () => ws?.close();
      } catch {
        retryTimer = setTimeout(connect, 4000);
      }
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      ws?.close();
    };
  }, []);

  const subscribe = useCallback((listener: (ev: RealtimeEvent) => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  return <Ctx.Provider value={{ connected, lastEvent, subscribe }}>{children}</Ctx.Provider>;
}

export function useRealtime() {
  return useContext(Ctx);
}
