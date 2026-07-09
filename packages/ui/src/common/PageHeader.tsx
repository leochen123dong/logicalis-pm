import * as React from 'react';
import { Breadcrumb } from 'antd';
import clsx from 'clsx';

export interface BreadcrumbItem {
  title: React.ReactNode;
  href?: string;
  onClick?: () => void;
}

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  extra?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * PageHeader — Standard page title row with optional breadcrumbs and
 * an action slot. Used at the top of every dashboard / detail page.
 */
export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  extra,
  className,
  style,
}: PageHeaderProps): React.ReactElement {
  return (
    <div
      className={clsx('logicalis-page-header', className)}
      style={{
        paddingBottom: 16,
        borderBottom: '1px solid #E8E8E8',
        marginBottom: 24,
        ...style,
      }}
    >
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb
          items={breadcrumbs.map((b, i) => ({
            title: b.href ? <a href={b.href}>{b.title}</a> : b.title,
            onClick: b.onClick,
            key: i,
          }))}
          style={{ marginBottom: 8 }}
        />
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0, color: '#1F1F1F' }}>{title}</h1>
          {subtitle && (
            <div style={{ marginTop: 4, color: '#595959', fontSize: 14 }}>{subtitle}</div>
          )}
        </div>
        {extra && <div style={{ flexShrink: 0 }}>{extra}</div>}
      </div>
    </div>
  );
}