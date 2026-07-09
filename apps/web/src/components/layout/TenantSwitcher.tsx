'use client';

import { useEffect, useState } from 'react';
import { Select, Space } from 'antd';

interface Tenant {
  id: string;
  name: string;
}

const STORAGE_KEY = 'logicalis.activeTenantId';

/**
 * TenantSwitcher reads the list of tenants from /api/tenants (which the
 * API derives from the Clerk session's organization memberships) and
 * persists the active selection in localStorage. Other modules read it
 * via `useTenant()` to filter queries.
 */
export function TenantSwitcher() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [active, setActive] = useState<string | undefined>(undefined);

  useEffect(() => {
    const stored =
      typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) ?? undefined : undefined;
    setActive(stored);

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tenants`, {
          credentials: 'include',
        });
        if (!res.ok) return;
        const body = (await res.json()) as { data?: Tenant[] };
        if (!cancelled && body.data) {
          setTenants(body.data);
          if (!stored && body.data[0]) {
            setActive(body.data[0].id);
            window.localStorage.setItem(STORAGE_KEY, body.data[0].id);
          }
        }
      } catch {
        // ignore — non-fatal in MVP
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onChange = (value: string) => {
    setActive(value);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, value);
      // Force a reload so queries re-fetch with the new tenant context.
      window.location.reload();
    }
  };

  return (
    <Space>
      <Select
        value={active}
        onChange={onChange}
        style={{ minWidth: 200 }}
        placeholder="选择组织"
        options={tenants.map((t) => ({ value: t.id, label: t.name }))}
      />
    </Space>
  );
}