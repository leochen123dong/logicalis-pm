import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { Download, Receipt } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { apiList, ApiError } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';

export const metadata = { title: '账单' };

interface Invoice {
  id: string;
  code: string;
  projectName?: string;
  amountCents: number;
  currency: string;
  status: 'draft' | 'issued' | 'paid' | 'overdue' | 'void';
  issuedAt: string;
  dueDate: string;
  paidAt?: string;
}

const STATUS_LABEL: Record<Invoice['status'], string> = {
  draft: '草稿',
  issued: '已开具',
  paid: '已付款',
  overdue: '已逾期',
  void: '已作废',
};

const STATUS_VARIANT: Record<
  Invoice['status'],
  'default' | 'secondary' | 'destructive' | 'success' | 'warning'
> = {
  draft: 'secondary',
  issued: 'warning',
  paid: 'success',
  overdue: 'destructive',
  void: 'secondary',
};

async function fetchInvoices(): Promise<Invoice[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    const res = await apiList<Invoice>('/portal/invoices', undefined, {
      token,
      cookie,
    });
    return res.items;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn('[portal] failed to load invoices:', err);
    }
    return [];
  }
}

export default async function BillingPage() {
  const invoices = await fetchInvoices();

  const totals = invoices.reduce(
    (acc, i) => {
      acc.amountCents += i.amountCents;
      if (i.status === 'paid') acc.paidCents += i.amountCents;
      else acc.outstandingCents += i.amountCents;
      return acc;
    },
    { amountCents: 0, paidCents: 0, outstandingCents: 0 },
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="账单"
        description="查看您的发票及付款状态。"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              累计开票金额
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatCurrency(totals.amountCents, 'CNY')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              已付款
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-green-700">
              {formatCurrency(totals.paidCents, 'CNY')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              待付款
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-amber-700">
              {formatCurrency(totals.outstandingCents, 'CNY')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">发票列表</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <EmptyState
              Icon={Receipt}
              title="暂无发票"
              description="当项目进入开票节点后，发票将自动出现在此处。"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>发票编号</TableHead>
                  <TableHead>项目</TableHead>
                  <TableHead>开票日期</TableHead>
                  <TableHead>到期日</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="w-16" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs">
                      {inv.code}
                    </TableCell>
                    <TableCell>{inv.projectName ?? '—'}</TableCell>
                    <TableCell className="text-xs">
                      {formatDate(inv.issuedAt)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatDate(inv.dueDate)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(inv.amountCents, inv.currency)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[inv.status]}>
                        {STATUS_LABEL[inv.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" disabled>
                        <Download className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}