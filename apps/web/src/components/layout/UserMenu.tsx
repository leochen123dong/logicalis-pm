'use client';

import { UserButton } from '@clerk/nextjs';

/**
 * Thin wrapper around Clerk's <UserButton /> so we keep a stable import
 * surface in case we need to swap the underlying identity provider later.
 */
export function UserMenu() {
  return (
    <UserButton
      afterSignOutUrl="/sign-in"
      appearance={{
        elements: {
          avatarBox: { width: 32, height: 32 },
        },
      }}
    />
  );
}