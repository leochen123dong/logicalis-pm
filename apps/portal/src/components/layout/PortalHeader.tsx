'use client';

import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserMenu } from './UserMenu';

/**
 * Top bar of the portal. Kept deliberately minimal — no breadcrumbs
 * (we use page-level PageHeader instead), no global search.
 */
export function PortalHeader() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="text-sm text-muted-foreground">欢迎回来</div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="通知"
          className="text-muted-foreground"
        >
          <Bell className="h-4 w-4" />
        </Button>
        <UserMenu />
      </div>
    </header>
  );
}