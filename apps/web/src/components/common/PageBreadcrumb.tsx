'use client';

import { Breadcrumb } from 'antd';
import Link from 'next/link';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PageBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <Breadcrumb
      items={items.map((item, idx) => ({
        title:
          item.href && idx < items.length - 1 ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            item.label
          ),
      }))}
      style={{ marginBottom: 16 }}
    />
  );
}