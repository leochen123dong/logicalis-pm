'use client';

import { useEffect, useRef, useState } from 'react';

export interface SSEMessage<T = unknown> {
  id?: string;
  event?: string;
  data: T;
  raw: string;
}

/**
 * Subscribe to a Server-Sent Events endpoint. Returns the running buffer
 * of parsed messages plus a `clear` method. Reconnects automatically
 * after 3s if the connection drops.
 */
export function useSSE<T = unknown>(url: string | null | undefined) {
  const [messages, setMessages] = useState<SSEMessage<T>[]>([]);
  const sourceRef = useRef<EventSource | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const es = new EventSource(url, { withCredentials: true });
      sourceRef.current = es;

      es.onmessage = (e: MessageEvent<string>) => {
        try {
          const data = JSON.parse(e.data) as T;
          setMessages((prev) => [...prev, { data, raw: e.data, event: 'message' }]);
        } catch {
          setMessages((prev) => [...prev, { data: e.data as unknown as T, raw: e.data }]);
        }
      };

      es.onerror = () => {
        es.close();
        sourceRef.current = null;
        if (!cancelled) {
          retryRef.current = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (retryRef.current) clearTimeout(retryRef.current);
      sourceRef.current?.close();
    };
  }, [url]);

  const clear = () => setMessages([]);

  return { messages, clear };
}