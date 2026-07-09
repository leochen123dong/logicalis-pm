/**
 * Bootstrap.
 *
 * Responsibilities:
 *  - Sentry init (no-op when SENTRY_DSN is unset)
 *  - Helmet (security headers)
 *  - CORS allow-list for web/portal/localhost dev ports
 *  - Global validation pipe (Zod-driven via nestjs-zod)
 *  - Global exception filter (Sentry capture + structured JSON error)
 *  - /api global prefix so all controllers live under /api
 */

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger, INestApplication } from '@nestjs/common';
import { Logger as PinoLogger } from 'nestjs-pino';
import helmet from 'helmet';
import * as Sentry from '@sentry/node';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ConfigService } from './config/configuration.js';

async function bootstrap(): Promise<void> {
  const cfg = process.env;

  if (cfg.SENTRY_DSN) {
    Sentry.init({
      dsn: cfg.SENTRY_DSN,
      environment: cfg.NODE_ENV ?? 'development',
      tracesSampleRate: Number(cfg.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    });
  }

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(PinoLogger));

  app.use(helmet());
  app.use(cookieParser());

  app.enableCors({
    origin: (origin, callback) => {
      const allowed = [
        cfg.WEB_BASE_URL ?? 'http://localhost:3000',
        cfg.PORTAL_BASE_URL ?? 'http://localhost:3001',
      ];
      if (!origin) return callback(null, true); // mobile / curl
      if (allowed.includes(origin)) return callback(null, true);
      if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`), false);
    },
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const configService = app.get(ConfigService);
  const port = Number(cfg.API_PORT ?? configService.get<number>('app.api.port') ?? 4000);

  await app.listen(port);
  Logger.log(`API ready at http://localhost:${port}/api`, 'Bootstrap');

  // Graceful shutdown — drains BullMQ workers, closes Prisma, flushes Sentry.
  app.enableShutdownHooks();
  shutdown(app);
}

function shutdown(app: INestApplication): void {
  const onSignal = async (signal: string) => {
    Logger.log(`Received ${signal}, shutting down…`, 'Bootstrap');
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void onSignal('SIGINT'));
  process.on('SIGTERM', () => void onSignal('SIGTERM'));
}

void bootstrap();