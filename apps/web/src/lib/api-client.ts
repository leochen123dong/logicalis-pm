/**
 * Thin `fetch` wrapper around the NestJS API.
 *
 * Conventions:
 *   - All requests are JSON.
 *   - Cookies are sent via `credentials: 'include'` so the Clerk session
 *     cookie is forwarded to the API for auth.
 *   - Errors are normalized to the `ApiError` shape defined in
 *     `@logicalis/shared-types`; we throw so React Query can capture them.
 *   - The base URL is read from `NEXT_PUBLIC_API_URL`.
 */

import type { ApiError, ApiResponse } from '@logicalis/shared-types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiClientError extends Error {
  readonly status: number;
  readonly payload: ApiError | undefined;

  constructor(status: number, message: string, payload?: ApiError) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.payload = payload;
  }
}

type RequestInitJson = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  headers?: Record<string, string>;
};

async function request<T>(method: string, path: string, init?: RequestInitJson): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers ?? {}),
  };

  const tenantId =
    typeof window !== 'undefined' ? window.localStorage.getItem('logicalis.activeTenantId') : null;
  if (tenantId) headers['X-Tenant-Id'] = tenantId;

  const { body, ...rest } = init ?? {};
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  if (!res.ok) {
    let payload: ApiError | undefined;
    try {
      const body = (await res.json()) as ApiResponse<unknown>;
      if (!body.success && body.error) payload = body.error;
    } catch {
      // body wasn't JSON — keep payload undefined
    }
    throw new ApiClientError(res.status, `${res.status} ${res.statusText}`, payload);
  }

  // Some endpoints return 204; guard against empty-body JSON parse.
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export function apiGet<T>(path: string, init?: RequestInitJson): Promise<T> {
  return request<T>('GET', path, init);
}

export function apiPost<T>(path: string, body?: unknown, init?: RequestInitJson): Promise<T> {
  return request<T>('POST', path, { ...init, body });
}

export function apiPatch<T>(path: string, body?: unknown, init?: RequestInitJson): Promise<T> {
  return request<T>('PATCH', path, { ...init, body });
}

export function apiDelete<T>(path: string, init?: RequestInitJson): Promise<T> {
  return request<T>('DELETE', path, init);
}