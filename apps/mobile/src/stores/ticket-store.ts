/**
 * Offline ticket queue.
 *
 * When a field engineer submits a work log, adds photos, resolves a
 * ticket, or performs any other mutation while offline, the request
 * is appended to this queue. The queue is persisted to MMKV so it
 * survives an app restart. When the device comes back online, the
 * `drain` function replays each request in FIFO order.
 *
 * The queue is also exposed to the UI as a list (length, "syncing",
 * "failed"). Components like the offline banner and the profile
 * screen subscribe to its length.
 */
import { create } from 'zustand';
import { storage, StorageKeys } from '@/lib/storage';
import { useNetworkStore } from './network-store';
import { getAuthToken } from '@/lib/auth';
import { env } from '@/lib/env';

export type QueuedRequestStatus = 'pending' | 'in_flight' | 'failed' | 'done';

export interface QueuedRequest {
  id: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  timestamp: number;
  /** Number of times we've tried to replay this request. */
  attempts: number;
  status: QueuedRequestStatus;
  lastError?: string;
  /** Human-readable description, e.g. "提交工单 TKT-2024-00123 的解决记录". */
  description?: string;
}

const QUEUE_MAX = 500;

interface TicketQueueState {
  items: QueuedRequest[];
  syncing: boolean;
  enqueue: (req: Omit<QueuedRequest, 'id' | 'attempts' | 'status'>) => Promise<QueuedRequest>;
  drain: () => Promise<void>;
  retry: (id: string) => Promise<void>;
  clear: () => void;
  hydrate: () => void;
  setStatus: (id: string, status: QueuedRequestStatus, error?: string) => void;
}

function persist(items: QueuedRequest[]) {
  // Cap the queue to avoid unbounded growth. The oldest `done` items
  // are evicted first; if all are still pending we keep them all.
  const sorted = [...items].sort((a, b) => a.timestamp - b.timestamp);
  const done = sorted.filter((i) => i.status === 'done');
  const live = sorted.filter((i) => i.status !== 'done');
  if (done.length > QUEUE_MAX) {
    items = [...live, ...done.slice(done.length - QUEUE_MAX)];
  }
  storage.setJSON(StorageKeys.QueueSnapshot, items);
}

function makeId(): string {
  return `q_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function sendOne(req: QueuedRequest): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = getAuthToken();
  try {
    const res = await fetch(`${env.EXPO_PUBLIC_API_URL}${req.path}`, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, error: `${res.status} ${res.statusText} ${text}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network error' };
  }
}

export const useTicketQueueStore = create<TicketQueueState>((set, get) => ({
  items: [],
  syncing: false,

  hydrate: () => {
    const snapshot = storage.getJSON<QueuedRequest[]>(StorageKeys.QueueSnapshot);
    if (snapshot) set({ items: snapshot });
  },

  enqueue: async (req) => {
    const item: QueuedRequest = {
      id: makeId(),
      attempts: 0,
      status: 'pending',
      ...req,
    };
    const items = [...get().items, item];
    set({ items });
    persist(items);
    return item;
  },

  setStatus: (id, status, error) => {
    const items = get().items.map((i) => (i.id === id ? { ...i, status, lastError: error } : i));
    set({ items });
    persist(items);
  },

  clear: () => {
    set({ items: [] });
    persist([]);
  },

  retry: async (id) => {
    const item = get().items.find((i) => i.id === id);
    if (!item) return;
    await get().drain();
  },

  drain: async () => {
    if (get().syncing) return;
    if (!useNetworkStore.getState().isOnline) return;
    set({ syncing: true });
    try {
      // Snapshot the queue so concurrent enqueues during the drain
      // don't get lost.
      const snapshot = get().items
        .filter((i) => i.status === 'pending' || i.status === 'failed')
        .sort((a, b) => a.timestamp - b.timestamp);

      for (const req of snapshot) {
        // Re-check connectivity before each request — the network may
        // drop mid-drain.
        if (!useNetworkStore.getState().isOnline) break;
        get().setStatus(req.id, 'in_flight');
        const result = await sendOne(req);
        if (result.ok) {
          get().setStatus(req.id, 'done');
        } else {
          const attempts = req.attempts + 1;
          const items = get().items.map((i) =>
            i.id === req.id
              ? { ...i, status: 'failed' as QueuedRequestStatus, attempts, lastError: result.error }
              : i,
          );
          set({ items });
          persist(items);
        }
      }

      // Prune the done items after a successful drain.
      const remaining = get().items.filter((i) => i.status !== 'done');
      set({ items: remaining });
      persist(remaining);
    } finally {
      set({ syncing: false });
    }
  },
}));

// Convenience re-exports used by the api-client.
export async function addToQueue(req: Omit<QueuedRequest, 'id' | 'attempts' | 'status'>) {
  return useTicketQueueStore.getState().enqueue(req);
}

export async function getQueue(): Promise<QueuedRequest[]> {
  return useTicketQueueStore.getState().items;
}
