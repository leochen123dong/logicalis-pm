/**
 * AllExceptionsFilter — uniform JSON error envelope + Sentry capture.
 *
 * Wire format:
 *   { statusCode, error, message, details?, requestId?, timestamp }
 *
 * HTTP semantics:
 *   - HttpException → status from exception
 *   - ZodError      → 422 Unprocessable Entity
 *   - everything else → 500 Internal Server Error
 */

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import * as Sentry from '@sentry/node';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as { message?: string | string[]; error?: string };
        message = b.message ?? exception.message;
      }
    } else if (exception instanceof ZodError) {
      statusCode = HttpStatus.UNPROCESSABLE_ENTITY;
      message = 'Validation failed';
      details = exception.flatten();
    } else if (exception instanceof Error) {
      message = exception.message;
      // 5xx goes to Sentry; 4xx does not (those are user errors).
      if (statusCode >= 500 && process.env.SENTRY_DSN) {
        Sentry.captureException(exception, {
          tags: { requestId: req.requestId ?? 'unknown' },
        });
      }
    }

    this.logger.error(
      `[${req.method} ${req.url}] → ${statusCode} ${Array.isArray(message) ? message.join('; ') : message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    res.status(statusCode).json({
      statusCode,
      error: HttpStatus[statusCode] ?? 'Error',
      message,
      ...(details ? { details } : {}),
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
}