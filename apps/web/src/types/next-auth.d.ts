/**
 * Module augmentation for Next.js / Clerk integration. We extend the
 * built-in `NextAuth`-style session shape with the Logicalis-specific
 * fields that show up on every authenticated request.
 */

import type { AuthContext } from '@logicalis/shared-types';

declare module 'next' {
  interface NextApiRequest {
    auth?: AuthContext;
  }
}

declare global {
  interface Window {
    __LOGICALIS_TENANT_ID__?: string;
  }
}

export {};