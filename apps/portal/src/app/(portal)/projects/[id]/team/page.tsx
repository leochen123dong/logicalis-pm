import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { TeamList, type TeamMember } from '@/components/project/TeamList';
import { apiRequest, ApiError } from '@/lib/api-client';

export const metadata = { title: '项目团队' };

type Props = { params: Promise<{ id: string }> };

async function fetchTeam(projectId: string): Promise<TeamMember[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<TeamMember[]>(
      `/portal/projects/${projectId}/team`,
      { token, cookie },
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    throw err;
  }
}

export default async function TeamPage({ params }: Props) {
  const { id } = await params;
  const team = await fetchTeam(id);
  if (!team) notFound();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href={`/projects/${id}`}>
          <ArrowLeft className="h-4 w-4" />
          返回项目详情
        </Link>
      </Button>

      <PageHeader
        title="项目团队"
        description="您日常对接的 Logicalis 团队成员。"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">团队成员</CardTitle>
        </CardHeader>
        <CardContent>
          <TeamList members={team} />
        </CardContent>
      </Card>
    </div>
  );
}