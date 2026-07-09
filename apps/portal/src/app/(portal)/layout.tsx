import { PortalNav } from '@/components/layout/PortalNav';
import { PortalHeader } from '@/components/layout/PortalHeader';
import { ensureCustomerRole } from '@/lib/auth';

/**
 * Portal shell — left rail + header + main content area.
 *
 * `ensureCustomerRole` runs at the layout level so any non-customer
 * accidentally landing on /portal is bounced to the staff web before
 * any child page renders.
 */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureCustomerRole();

  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr]">
      <aside className="border-r bg-white">
        <PortalNav />
      </aside>
      <div className="flex flex-col">
        <PortalHeader />
        <main className="flex-1 bg-muted/20 p-6">{children}</main>
      </div>
    </div>
  );
}