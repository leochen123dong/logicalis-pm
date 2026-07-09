import type { Config } from 'tailwindcss';

/**
 * Tailwind is ONLY used for shadcn primitives (when we eventually add them
 * for the customer portal's shared UI package). The main employee dashboard
 * uses Ant Design 5 — Tailwind utility classes are intentionally minimal.
 */
const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;