/**
 * API client for the customer portal.
 *
 * Wraps the shared `ApiResponse<T>` envelope used by the NestJS API
 * (`apps/api`). All non-paginated endpoints return `{ success, data }`;
 * paginated endpoints return `{ success, data: { items, total, ... } }`.
 *
 * Auth: every request carries the Clerk session token via the
 * `Authorization: Bearer <token>` header so the API can hydrate the
 * `AuthContext` and enforce `customer`-role scoping on the backend.
 */

import type { ApiResponse, Paginated } from '@logicalis/shared-types';
import { env } from './env';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Bearer token. If omitted, the caller should pass via `getToken()` from Clerk. */
  token?: string | null;
  /** Server-only: forward the raw cookie header. */
  cookie?: string | null;
  signal?: AbortSignal;
};

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = env.apiBaseUrl.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${cleanPath}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function parseEnvelope<T>(res: Response): Promise<T> {
  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(
      res.status,
      'invalid_response',
      '服务器返回了非 JSON 响应，请稍后重试。',
    );
  }

  if (!payload || typeof payload !== 'object' || !('success' in payload)) {
    throw new ApiError(
      res.status,
      'invalid_envelope',
      '服务器返回了无法识别的响应。',
    );
  }

  if (payload.success === false) {
    throw new ApiError(
      res.status,
      payload.error.code,
      payload.error.message,
      payload.error.details,
    );
  }

  return payload.data as T;
}

export async function apiRequest<T>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, query, token, cookie, signal } = opts;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
      // Customer data is per-tenant; never serve stale cached responses.
      cache: 'no-store',
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new ApiError(0, 'network_error', `网络异常：${reason}`);
  }

  return parseEnvelope<T>(res);
}

/** Typed helper for paginated list endpoints. */
export async function apiList<T>(
  path: string,
  query: RequestOptions['query'] = {},
  opts: Omit<RequestOptions, 'query' | 'body'> = {},
): Promise<Paginated<T>> {
  return apiRequest<Paginated<T>>(path, { ...opts, query });
}