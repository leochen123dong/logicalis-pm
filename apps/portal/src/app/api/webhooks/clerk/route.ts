import { headers } from 'next/headers';
import { Webhook } from 'svix';
import { NextResponse } from 'next/server';

/**
 * Clerk webhook receiver.
 *
 * The portal mirrors the staff web: the *source of truth* for users
 * and roles is the Clerk tenant. This handler forwards key events
 * (user.created / user.updated / user.deleted) to the API server's
 * `/internal/webhooks/clerk` endpoint so it can keep its `users` and
 * `user_roles` tables in sync.
 *
 * In Phase 1 the API is the only writer to Postgres — the portal
 * itself never touches the DB.
 */

const CLERK_WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!CLERK_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: { code: 'misconfigured', message: 'CLERK_WEBHOOK_SECRET 未配置' } },
      { status: 500 },
    );
  }

  const payload = await req.text();
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return NextResponse.json(
      { error: { code: 'missing_signature', message: '缺少 Svix 签名头' } },
      { status: 400 },
    );
  }

  const wh = new Webhook(CLERK_WEBHOOK_SECRET);
  let event: { type: string; data: unknown };
  try {
    event = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as { type: string; data: unknown };
  } catch {
    return NextResponse.json(
      { error: { code: 'invalid_signature', message: '签名校验失败' } },
      { status: 400 },
    );
  }

  // Forward to the API. The API is responsible for upserting into
  // Postgres, syncing roles from publicMetadata.roles[], etc.
  try {
    const res = await fetch(`${API_BASE_URL}/internal/webhooks/clerk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // We re-sign with the API's own secret via the server's
        // middleware so the API can verify the hop. For Phase 1 we
        // assume a shared network boundary; Phase 2 will rotate keys.
        'X-Portal-Source': 'logicalis-portal',
      },
      body: JSON.stringify(event),
    });
    if (!res.ok) {
      return NextResponse.json(
        {
          error: {
            code: 'upstream_failed',
            message: `API 返回 ${res.status}`,
          },
        },
        { status: 502 },
      );
    }
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: 'upstream_unreachable',
          message: err instanceof Error ? err.message : 'unknown',
        },
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ success: true });
}