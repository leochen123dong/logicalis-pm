'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useClerk } from '@clerk/nextjs';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

/**
 * Avatar + dropdown in the portal header. Renders the user's initials
 * (CJK-aware) and exposes a sign-out action via Clerk.
 */
export function UserMenu() {
  const { displayName, initials } = useAuth();
  const { signOut } = useClerk();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="账户菜单"
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary transition-colors hover:bg-primary/20',
          )}
        >
          {initials}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[180px] rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          <div className="px-3 py-2 text-sm">
            <div className="font-medium">{displayName}</div>
            <div className="text-xs text-muted-foreground">客户账户</div>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild>
            <a
              href="/account"
              className="flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <UserIcon className="h-4 w-4" />
              账户设置
            </a>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <button
              type="button"
              onClick={() => signOut({ redirectUrl: '/sign-in' })}
              className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </button>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}