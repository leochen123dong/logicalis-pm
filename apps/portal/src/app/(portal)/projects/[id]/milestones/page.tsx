import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { MilestoneProgress } from '@/components/project/MilestoneProgress';
import { apiRequest, ApiError } from '@/lib/api-client';
import type { Milestone } from '@logicalis/shared-types';

export const metadata = { title: '项目里程碑' };

type Props = { params: Promise<{ id: string }> };

async function fetchMilestones(projectId: string): Promise<Milestone[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<Milestone[]>(
      `/portal/projects/${projectId}/milestones`,
      { token, cookie },
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    throw err;
  }
}

export default async function MilestonesPage({ params }: Props) {
  const { id } = await params;
  const milestones = await fetchMilestones(id);
  if (!milestones) notFound();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href={`/projects/${id}`}>
          <ArrowLeft className="h-4 w-4" />
          返回项目详情
        </Link>
      </Button>

      <PageHeader
        title="项目里程碑"
        description="每个里程碑对应一个交付节点；带 G 编号的为需您签字确认的交接门。"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">里程碑时间线</CardTitle>
        </CardHeader>
        <CardContent>
          <MilestoneProgress milestones={milestones} />
        </CardContent>
      </Card>
    </div>
  );
}