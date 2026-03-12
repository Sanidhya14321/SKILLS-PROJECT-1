import { useEffect, useState } from 'react';

export interface AgentStreamEvent {
  raw: string;
  parsed: Record<string, unknown> | null;
}

export function useAgentStream(sessionId: string | null) {
  const [events, setEvents] = useState<AgentStreamEvent[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    const url = `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'}/agents/runs/${sessionId}/stream`;
    const source = new EventSource(url, { withCredentials: true });

    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);
    source.onmessage = (ev) => {
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(ev.data) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
      setEvents((prev) => [...prev, { raw: ev.data, parsed }]);
    };

    return () => {
      source.close();
      setConnected(false);
    };
  }, [sessionId]);

  return { connected, events };
}
