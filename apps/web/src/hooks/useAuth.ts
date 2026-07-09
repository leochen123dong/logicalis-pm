'use client';

import { useUser } from '@clerk/nextjs';
import type { AuthContext, UserRole } from '@logicalis/shared-types';
import { useTenant } from '@/lib/tenant';
import { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api-client';

interface MeResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
    roles: UserRole[];
  };
}

/**
 * Hook facade that returns the current AuthContext enriched with the
 * user's full DB record (id, roles, etc.). Returns `null` until the
 * Clerk session and /api/me call have both resolved.
 */
export function useAuth(): AuthContext | null {
  const { user, isLoaded } = useUser();
  const tenantId = useTenant();
  const [profile, setProfile] = useState<MeResponse['user'] | null>(null);

  useEffect(() => {
    if (!isLoaded || !user || !tenantId) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await apiGet<{ data: MeResponse }>('/api/me');
        if (!cancelled) setProfile(data.data.user);
      } catch {
        // Non-fatal — keep the basic Clerk identity in context.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, user, tenantId]);

  if (!isLoaded || !user || !tenantId) return null;

  return {
    userId: profile?.id ?? user.id,
    tenantId,
    roles: profile?.roles ?? [],
  };
}