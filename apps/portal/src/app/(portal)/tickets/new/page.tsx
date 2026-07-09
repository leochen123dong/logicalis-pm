import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { TicketForm } from '@/components/ticket/TicketForm';

export const metadata = { title: '提交工单' };

export default function NewTicketPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href="/tickets">
          <ArrowLeft className="h-4 w-4" />
          返回工单列表
        </Link>
      </Button>

      <PageHeader
        title="提交服务工单"
        description="请尽量详细地描述您遇到的问题，以便我们的工程师快速定位与处理。"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">工单信息</CardTitle>
        </CardHeader>
        <CardContent>
          <TicketForm />
        </CardContent>
      </Card>
    </div>
  );
}