/**
 * useOfflineQueue — a thin reactive wrapper around the ticket queue
 * store. Use this from components that need to display the queue
 * length, status, or trigger a manual drain.
 *
 * There are two flavours:
 *   - `useOfflineQueue()` returns the full items list (re-renders on
 *     any change). Good for a queue management screen.
 *   - `useOfflineQueueCount()` returns just the counters and the
 *     drain/retry/clear actions. Good for the profile banner.
 */
import { useCallback } from 'react';
import { useTicketQueueStore, type QueuedRequest } from '@/stores/ticket-store';

export function useOfflineQueue(): QueuedRequest[] {
  return useTicketQueueStore((s) => s.items);
}

export interface OfflineQueueActions {
  items: QueuedRequest[];
  pendingCount: number;
  failedCount: number;
  syncing: boolean;
  drain: () => Promise<void>;
  retry: (id: string) => Promise<void>;
  clear: () => void;
}

export function useOfflineQueueActions(): OfflineQueueActions {
  const items = useTicketQueueStore((s) => s.items);
  const syncing = useTicketQueueStore((s) => s.syncing);
  const drain = useTicketQueueStore((s) => s.drain);
  const retry = useTicketQueueStore((s) => s.retry);
  const clear = useTicketQueueStore((s) => s.clear);

  const drainStable = useCallback(() => drain(), [drain]);
  const retryStable = useCallback((id: string) => retry(id), [retry]);

  return {
    items,
    pendingCount: items.filter((i) => i.status === 'pending' || i.status === 'in_flight').length,
    failedCount: items.filter((i) => i.status === 'failed').length,
    syncing,
    drain: drainStable,
    retry: retryStable,
    clear,
  };
}
