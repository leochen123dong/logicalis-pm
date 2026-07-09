'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'logicalis.activeTenantId';

/**
 * Reads the active tenant id from localStorage. The first render on the
 * client returns `null` to avoid hydration mismatches; callers should
 * tolerate `null` and re-render once `useEffect` populates the value.
 */
export function useTenant(): string | null {
  const [tenantId, setTenantId] = useState<string | null>(null);

  useEffect(() => {
    setTenantId(window.localStorage.getItem(STORAGE_KEY));
  }, []);

  return tenantId;
}

export function setActiveTenantId(id: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, id);
}

export function getActiveTenantId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(STORAGE_KEY);
}