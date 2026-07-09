'use client';

/**
 * Customer-facing sidebar. Fewer items than the staff web, friendlier
 * labels, and an explicit "logout" affordance for non-technical users.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FolderKanban,
  LifeBuoy,
  Receipt,
  UserCircle2,
  Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { env } from '@/lib/env';

type NavItem = {
  href: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
};

const items: NavItem[] = [
  { href: '/projects', label: '我的项目', Icon: FolderKanban },
  { href: '/tickets', label: '我的工单', Icon: LifeBuoy },
  { href: '/billing', label: '账单', Icon: Receipt },
  { href: '/account', label: '账户', Icon: UserCircle2 },
];

export function PortalNav() {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <Link
        href="/projects"
        className="flex h-16 items-center gap-2 border-b px-6"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="font-semibold text-primary">{env.appName}</div>
          <div className="text-xs text-muted-foreground">Logicalis</div>
        </div>
      </Link>

      <nav className="flex-1 space-y-1 p-3">
        {items.map(({ href, label, Icon }) => {
          const active =
            pathname === href || pathname?.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4 text-xs text-muted-foreground">
        <p>需要帮助？请联系您的项目对接人，</p>
        <p>或在「我的工单」中提交服务请求。</p>
      </div>
    </div>
  );
}