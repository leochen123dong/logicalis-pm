import { APIRequestContext, request as playwrightRequest } from '@playwright/test';

/**
 * Lightweight API client used by specs when they want to assert server-side
 * state without going through the UI. Tenant + auth headers are stamped on
 * every request so specs don't have to repeat boilerplate.
 */
export type ApiClient = {
  get: <T = unknown>(path: string) => Promise<T>;
  post: <T = unknown>(path: string, body?: unknown) => Promise<T>;
  patch: <T = unknown>(path: string, body?: unknown) => Promise<T>;
  put: <T = unknown>(path: string, body?: unknown) => Promise<T>;
  del: <T = unknown>(path: string) => Promise<T>;
  raw: APIRequestContext;
  withAuthCookie: (cookie: string) => ApiClient;
};

export type ApiClientOptions = {
  baseURL?: string;
  tenantId?: string;
  authCookie?: string;
};

function buildHeaders(opts: ApiClientOptions): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (opts.tenantId) headers['x-tenant-id'] = opts.tenantId;
  return headers;
}

function attachCookie(
  ctx: APIRequestContext,
  cookie: string,
): APIRequestContext {
  const [pair] = cookie.split(';');
  const [name, ...rest] = pair.split('=');
  ctx.storageState({ cookies: [{ name, value: rest.join('='), domain: 'localhost', path: '/' }], origins: [] });
  return ctx;
}

export async function createApiClient(
  opts: ApiClientOptions = {},
): Promise<ApiClient> {
  const baseURL = opts.baseURL ?? process.env.API_BASE_URL ?? 'http://localhost:4000';
  const ctx = await playwrightRequest.newContext({
    baseURL,
    extraHTTPHeaders: buildHeaders(opts),
  });
  if (opts.authCookie) attachCookie(ctx, opts.authCookie);

  const wrap = <T>(p: Promise<{ ok: () => boolean; status: () => number; json: () => Promise<unknown>; text: () => Promise<string> }>): Promise<T> =>
    p.then(async (res) => {
      if (!res.ok()) {
        const body = await res.text();
        throw new Error(`API ${res.status()} on ${baseURL}: ${body}`);
      }
      return (await res.json()) as T;
    });

  return {
    raw: ctx,
    get: <T>(path: string) => wrap<T>(ctx.get(path)) as Promise<T>,
    post: <T>(path: string, body?: unknown) =>
      wrap<T>(ctx.post(path, { data: body as object })) as Promise<T>,
    patch: <T>(path: string, body?: unknown) =>
      wrap<T>(ctx.patch(path, { data: body as object })) as Promise<T>,
    put: <T>(path: string, body?: unknown) =>
      wrap<T>(ctx.put(path, { data: body as object })) as Promise<T>,
    del: <T>(path: string) => wrap<T>(ctx.delete(path)) as Promise<T>,
    withAuthCookie: (cookie: string) => {
      opts.authCookie = cookie;
      return createApiClient(opts).then((c) => c);
    },
  };
}

/**
 * Hit the seed endpoint to put the demo tenant in a known state. Safe to call
 * repeatedly — server is idempotent.
 */
export async function seedDemoData(): Promise<void> {
  const api = await createApiClient();
  await api.post('/test/seed', { reset: true, tenant: 'demo-si' });
  await api.raw.dispose();
}

/** Useful type guards for spec assertions. */
export const hasProperty = <K extends string>(
  obj: unknown,
  key: K,
): obj is Record<K, unknown> =>
  typeof obj === 'object' && obj !== null && key in obj;

export type OpportunitySummary = {
  id: string;
  name: string;
  stage: 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
  amount: number;
  customerId: string;
};

export type ProjectSummary = {
  id: string;
  code: string;
  name: string;
  status: string;
  phaseL4Unlocked: boolean;
};

export type TicketSummary = {
  id: string;
  subject: string;
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  status: string;
};