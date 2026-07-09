/**
 * Health endpoint for Next.js (apps/portal) — used by Docker / infra healthcheck.
 *
 * Process-only liveness probe. Returns 200 as long as the Node server is up.
 * Dependency health (DB / Redis) is checked by the API at /api/health/ready.
 */

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    { status: 'ok', service: 'portal', timestamp: new Date().toISOString() },
    { status: 200 },
  );
}
