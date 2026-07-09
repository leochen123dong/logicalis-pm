/**
 * Webhooks controller — `@Public()` because inbound webhooks cannot
 * carry a Clerk JWT. Verification uses Svix signatures instead.
 *
 * Important: we always return 200 (with `{ ok: true }`) even if the
 * service-level error handler swallowed an individual event, so Clerk
 * doesn't retry the whole batch.
 */

import { Body, Controller, Headers, HttpCode, Logger, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../common/auth/auth.decorators.js';
import { WebhooksService } from './webhooks.service.js';

@Controller('webhooks')
@Public()
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly svc: WebhooksService,
    private readonly config: ConfigService,
  ) {}

  @Post('clerk')
  @HttpCode(200)
  async clerk(
    @Req() req: Request,
    @Headers() headers: Record<string, string | string[]>,
    @Body() body: { type: string; data: Record<string, unknown> },
  ) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const clerkConfig = this.config.get('app.clerk' as any) as {
        webhookSecret?: string;
      };
      const secret = clerkConfig?.webhookSecret;
      if (secret) {
        const raw =
          (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(body);
        const ok = await this.svc.verifySignature(
          secret,
          headers as Record<string, string | string[] | undefined>,
          raw,
        );
        if (!ok) {
          this.logger.warn('Clerk webhook signature verification failed');
          return { ok: false };
        }
      }
      await this.svc.handleClerk(body);
      return { ok: true };
    } catch (err) {
      // Last-ditch safety net — the service already swallows per-event
      // errors, so a throw here means something truly catastrophic
      // (e.g. database unreachable). We still return 200 so Clerk doesn't
      // flood us with retries; the error is logged for ops to follow up.
      this.logger.error(
        `Clerk webhook top-level failure: ${(err as Error).message}`,
        (err as Error).stack,
      );
      return { ok: true, degraded: true };
    }
  }
}