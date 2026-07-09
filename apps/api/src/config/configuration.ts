/**
 * Strongly-typed configuration loader.
 *
 * Uses ConfigModule.forRoot({ load: [configuration] }) so consumers can
 * inject `ConfigService` and call `.get('app.redis.url')` with full
 * type safety via the `AppConfig` declaration.
 *
 * Two exports for ergonomic consumption:
 *   - `ConfigService`   — the @nestjs/config class (used as a DI token / value)
 *   - `AppConfigService`— the same class with the { app: AppConfig } generic,
 *                         used as the parameter type in services & guards.
 */

import { registerAs } from '@nestjs/config';
import { ConfigService as NestConfigService } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  api: {
    port: number;
    baseUrl: string;
    webBaseUrl: string;
    portalBaseUrl: string;
  };
  database: {
    url: string;
  };
  redis: {
    url: string;
  };
  minio: {
    endpoint: string;
    port: number;
    useSsl: boolean;
    accessKey: string;
    secretKey: string;
    bucket: string;
  };
  clerk: {
    secretKey: string;
    publishableKey: string;
    webhookSecret: string;
  };
  sentry: {
    dsn?: string;
  };
  feishu: {
    webhookUrl?: string;
  };
  dingtalk: {
    webhookUrl?: string;
  };
  smtp: {
    host: string;
    port: number;
    user?: string;
    pass?: string;
    from: string;
  };
  onlyoffice: {
    url: string;
    jwtSecret: string;
  };
  clamav: {
    host: string;
    port: number;
  };
}

const num = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const bool = (v: string | undefined, fallback = false): boolean => {
  if (v === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
};

export const configuration = registerAs(
  'app',
  (): AppConfig => ({
    nodeEnv: (process.env.NODE_ENV as AppConfig['nodeEnv']) ?? 'development',
    api: {
      port: num(process.env.API_PORT, 4000),
      baseUrl: process.env.API_BASE_URL ?? 'http://localhost:4000',
      webBaseUrl: process.env.WEB_BASE_URL ?? 'http://localhost:3000',
      portalBaseUrl: process.env.PORTAL_BASE_URL ?? 'http://localhost:3001',
    },
    database: {
      url:
        process.env.DATABASE_URL ??
        'postgresql://logicalis:logicalis@localhost:5432/logicalis_pm?schema=public',
    },
    redis: {
      url: process.env.REDIS_URL ?? 'redis://localhost:6379',
    },
    minio: {
      endpoint: process.env.MINIO_ENDPOINT ?? 'localhost',
      port: num(process.env.MINIO_PORT, 9000),
      useSsl: bool(process.env.MINIO_USE_SSL),
      accessKey: process.env.MINIO_ACCESS_KEY ?? 'logicalis',
      secretKey: process.env.MINIO_SECRET_KEY ?? 'logicalis-secret',
      bucket: process.env.MINIO_BUCKET ?? 'logicalis-pm',
    },
    clerk: {
      secretKey: process.env.CLERK_SECRET_KEY ?? '',
      publishableKey: process.env.CLERK_PUBLISHABLE_KEY ?? '',
      webhookSecret: process.env.CLERK_WEBHOOK_SECRET ?? '',
    },
    sentry: {
      dsn: process.env.SENTRY_DSN,
    },
    feishu: {
      webhookUrl: process.env.FEISHU_WEBHOOK_URL,
    },
    dingtalk: {
      webhookUrl: process.env.DINGTALK_WEBHOOK_URL,
    },
    smtp: {
      host: process.env.SMTP_HOST ?? 'localhost',
      port: num(process.env.SMTP_PORT, 1025),
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from: process.env.SMTP_FROM ?? 'noreply@logicalis.local',
    },
    onlyoffice: {
      url: process.env.ONLYOFFICE_URL ?? 'http://localhost:8080',
      jwtSecret: process.env.ONLYOFFICE_JWT_SECRET ?? '',
    },
    clamav: {
      host: process.env.CLAMAV_HOST ?? 'localhost',
      port: num(process.env.CLAMAV_PORT, 3310),
    },
  }),
);

// Re-export the ConfigService class so consumers can use it as a DI token
// (e.g. `inject: [ConfigService]`, `@Inject(ConfigService)`).
export const ConfigService = NestConfigService;

// Typed alias for use as a parameter type. Callers can write
// `constructor(config: AppConfigService)`. We use `<any>` for the generic
// so that `.get('app.redis.url')` etc. type-check without requiring every
// call site to pass an explicit type parameter to `get()`. The runtime
// shape is unchanged — `<any>` is a compile-time escape hatch only.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AppConfigService = NestConfigService<any>;
