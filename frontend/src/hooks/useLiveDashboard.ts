import { useEffect, useState } from 'react';

export interface LiveDashboardEvent {
  type: string;
  payload: Record<string, unknown>;
}

export function useLiveDashboard() {
  const [events, setEvents] = useState<LiveDashboardEvent[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const url = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/ws/dashboard';
    const socket = new WebSocket(url);

    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onmessage = (message) => {
      try {
        const parsed = JSON.parse(message.data) as LiveDashboardEvent;
        setEvents((prev) => [...prev, parsed]);
      } catch {
        // Ignore malformed events.
      }
    };

    return () => {
      socket.close();
    };
  }, []);

  return { connected, events };
}
