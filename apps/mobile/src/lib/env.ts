/**
 * Centralised, validated env access. Read once at startup and cache
 * the values. Anything sensitive should NOT be here (use
 * expo-secure-store instead). Uses Zod for runtime validation so
 * misconfigurations fail loudly in dev.
 */
import { z } from 'zod';

const Env = z.object({
  EXPO_PUBLIC_API_URL: z.string().url().default('http://localhost:4000'),
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1).default('pk_test_REPLACE_ME'),
  EXPO_PUBLIC_SENTRY_DSN: z.string().optional(),
  EXPO_PUBLIC_ENABLE_OFFLINE_QUEUE: z
    .string()
    .optional()
    .transform((v) => v !== 'false'),
  EXPO_PUBLIC_MAX_PHOTO_SIZE_MB: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : 10)),
});

const parsed = Env.safeParse(process.env);

if (!parsed.success) {
  // Don't crash the app — log a loud warning and fall back to defaults.
  // Most envs will be valid; the few that aren't are usually missing
  // the Clerk key in dev, which we still tolerate.
  // eslint-disable-next-line no-console
  console.warn('[env] invalid environment:', parsed.error.flatten().fieldErrors);
}

export const env = parsed.success
  ? parsed.data
  : ({
      EXPO_PUBLIC_API_URL: 'http://localhost:4000',
      EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_REPLACE_ME',
      EXPO_PUBLIC_ENABLE_OFFLINE_QUEUE: true,
      EXPO_PUBLIC_MAX_PHOTO_SIZE_MB: 10,
    } as z.infer<typeof Env>);
