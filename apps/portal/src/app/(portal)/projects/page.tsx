import { headers } from 'next/headers';
import { FolderKanban } from 'lucide-react';
import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { ProjectCard } from '@/components/project/ProjectCard';
import { apiList, ApiError } from '@/lib/api-client';
import type { Project, ProjectHealth, ProjectStatus } from '@logicalis/shared-types';

export const metadata = { title: '我的项目' };

type PortalProjectListItem = Project & {
  nextMilestoneName?: string;
  nextMilestoneDate?: string;
};

async function fetchMyProjects(): Promise<PortalProjectListItem[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    const res = await apiList<PortalProjectListItem>('/portal/projects', undefined, {
      token,
      cookie,
    });
    return res.items;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    // For MVP we render an empty state if the API isn't reachable yet.
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn('[portal] failed to load projects:', err);
    }
    return [];
  }
}

export default async function ProjectsPage() {
  const projects = await fetchMyProjects();

  return (
    <div className="space-y-6">
      <PageHeader
        title="我的项目"
        description="查看您委托给 Logicalis 的所有交付项目的实时进展。"
      />

      {projects.length === 0 ? (
        <EmptyState
          Icon={FolderKanban}
          title="暂无项目"
          description="当您的项目立项后，将自动出现在此处。您可以通过提交工单与我们联系。"
          action={
            <Button asChild>
              <Link href="/tickets/new">联系我们</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              id={p.id}
              code={p.code}
              name={p.name}
              status={p.status as ProjectStatus}
              health={p.health as ProjectHealth}
              nextMilestoneName={p.nextMilestoneName}
              nextMilestoneDate={p.nextMilestoneDate}
            />
          ))}
        </div>
      )}
    </div>
  );
}