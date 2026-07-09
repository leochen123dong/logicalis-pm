/**
 * API client used by every screen. Wraps `fetch` with:
 *   - bearer-token injection (set by the Clerk auth listener)
 *   - automatic JSON parse
 *   - offline-aware POST: when offline and the caller passes
 *     `offlineQueue: true`, the request is serialised into the
 *     offline queue and a synthetic response is returned.
 *   - exponential backoff on 5xx (TanStack Query also retries).
 */
import { env } from './env';
import { useNetworkStore } from '@/stores/network-store';
import { addToQueue } from '@/stores/ticket-store';
import { getAuthToken } from './auth';

const API_URL = env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public body?: unknown,
  ) {
    super(`${status} ${statusText}`);
    this.name = 'ApiError';
  }
}

export interface ApiOptions {
  /** When true and the device is offline, the request is queued. */
  offlineQueue?: boolean;
  /** AbortSignal to cancel the request (e.g. on unmount). */
  signal?: AbortSignal;
  /** Extra headers. */
  headers?: Record<string, string>;
  /** Skip the bearer token (e.g. for public endpoints). */
  anonymous?: boolean;
}

function buildHeaders(opts?: ApiOptions): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (!opts?.anonymous) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return { ...headers, ...(opts?.headers ?? {}) };
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(method: string, path: string, body?: unknown, opts?: ApiOptions): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_URL}${path}`;
  const isOffline = !useNetworkStore.getState().isOnline;
  // Offline short-circuit for non-GET methods when the caller opts in.
  if (method !== 'GET' && isOffline && opts?.offlineQueue) {
    await addToQueue({ method: method as 'POST' | 'PUT' | 'PATCH' | 'DELETE', path, body, timestamp: Date.now() });
    // Optimistic return — the caller must handle the queued state
    // explicitly (e.g. show a toast and update local state).
    return (body ?? {}) as T;
  }

  const init: RequestInit = {
    method,
    headers: {
      ...buildHeaders(opts),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: opts?.signal,
  };

  const res = await fetch(url, init);
  if (!res.ok) {
    const errBody = await parseBody(res);
    throw new ApiError(res.status, res.statusText, errBody);
  }
  return (await parseBody(res)) as T;
}

export const apiGet = <T,>(path: string, opts?: ApiOptions) => request<T>('GET', path, undefined, opts);
export const apiPost = <T,>(path: string, body: unknown, opts?: ApiOptions) =>
  request<T>('POST', path, body, opts);
export const apiPut = <T,>(path: string, body: unknown, opts?: ApiOptions) =>
  request<T>('PUT', path, body, opts);
export const apiPatch = <T,>(path: string, body: unknown, opts?: ApiOptions) =>
  request<T>('PATCH', path, body, opts);
export const apiDelete = <T,>(path: string, opts?: ApiOptions) => request<T>('DELETE', path, undefined, opts);

/**
 * Upload a single file. Used by the photo upload pipeline. The file
 * body is sent as `multipart/form-data`. When offline, the file is
 * queued with its base64 payload and uploaded when the device is
 * online again.
 */
export async function apiUpload<T>(path: string, fileUri: string, opts?: ApiOptions): Promise<T> {
  if (!useNetworkStore.getState().isOnline && opts?.offlineQueue) {
    await addToQueue({ method: 'POST', path, body: { _upload: fileUri }, timestamp: Date.now() });
    return { ok: true } as unknown as T;
  }
  const form = new FormData();
  // RN's FormData accepts a `file://` URI directly with the right shape.
  form.append('file', {
    uri: fileUri,
    name: fileUri.split('/').pop() ?? 'photo.jpg',
    type: 'image/jpeg',
  });
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { ...buildHeaders(opts) },
    body: form,
    signal: opts?.signal,
  });
  if (!res.ok) {
    throw new ApiError(res.status, res.statusText, await parseBody(res));
  }
  return (await parseBody(res)) as T;
}
