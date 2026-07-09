import { NextResponse, type NextRequest } from 'next/server';
import { Webhook } from 'svix';
import { parseServerEnv } from '@/lib/env';

/**
 * Clerk webhook receiver. Verifies the signature using Svix, then
 * forwards user lifecycle events to the API which mirrors the
 * canonical `users` row. In MVP we acknowledge with 200 after parsing
 * — the API call to mirror the user happens via a separate outbox-style
 * job queued by the API server itself.
 */
export async function POST(req: NextRequest) {
  const env = parseServerEnv();

  if (!env.CLERK_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'webhook not configured' }, { status: 503 });
  }

  const svixId = req.headers.get('svix-id');
  const svixTimestamp = req.headers.get('svix-timestamp');
  const svixSignature = req.headers.get('svix-signature');
  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: 'missing svix headers' }, { status: 400 });
  }

  const payload = await req.text();
  const wh = new Webhook(env.CLERK_WEBHOOK_SECRET);

  let event: { type: string; data: unknown };
  try {
    event = wh.verify(payload, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as { type: string; data: unknown };
  } catch (err) {
    return NextResponse.json(
      { error: `signature verification failed: ${(err as Error).message}` },
      { status: 400 },
    );
  }

  // Forward to the API's user-provisioning endpoint. We fire-and-forget
  // so the webhook response stays fast (<2s) and within Svix retry limits.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  void fetch(`${apiUrl}/api/internal/clerk/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  }).catch(() => {
    // Swallow — the API's own outbox retries on its own cadence.
  });

  return NextResponse.json({ received: true, type: event.type });
}