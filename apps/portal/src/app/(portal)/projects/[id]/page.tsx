import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { ArrowLeft, CalendarClock, FileText, Users } from 'lucide-react';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { PageHeader } from '@/components/common/PageHeader';
import { apiRequest, ApiError } from '@/lib/api-client';
import { formatDateLong } from '@/lib/format';
import type {
  Project,
  ProjectHealth,
  ProjectStatus,
} from '@logicalis/shared-types';

export const metadata = { title: '项目详情' };

const STATUS_LABEL: Record<ProjectStatus, string> = {
  initiating: '立项中',
  designing: '设计中',
  procuring: '采购中',
  implementing: '实施中',
  testing: '测试中',
  accepted: '已验收',
  on_hold: '暂停',
  cancelled: '已取消',
};

const HEALTH_LABEL: Record<ProjectHealth, string> = {
  on_track: '进展顺利',
  at_risk: '需要关注',
  off_track: '存在问题',
};

type Props = {
  params: Promise<{ id: string }>;
};

async function fetchProject(id: string): Promise<Project | null> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<Project>(`/portal/projects/${id}`, { token, cookie });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const project = await fetchProject(id);
  if (!project) notFound();

  // MVP: project.tags[0] may carry a serialized progress fraction
  // from the API's projection. Until the projection lands we just
  // default to 0 — the dedicated milestones tab is the source of truth.
  const progressFraction = 0;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href="/projects">
          <ArrowLeft className="h-4 w-4" />
          返回项目列表
        </Link>
      </Button>

      <PageHeader
        title={project.name}
        description={`项目编号：${project.code} · 客户：${project.customerId}`}
        actions={
          <>
            <Badge variant="outline">{STATUS_LABEL[project.status]}</Badge>
            <Badge
              variant={
                project.health === 'on_track'
                  ? 'success'
                  : project.health === 'at_risk'
                    ? 'warning'
                    : 'destructive'
              }
            >
              {HEALTH_LABEL[project.health]}
            </Badge>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">项目总进度</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress value={progressFraction * 100} label="项目总进度" />
            <p className="text-sm text-muted-foreground">
              请查看下方「里程碑」标签了解各阶段进展详情。
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">关键日期</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
              <span>计划开始：</span>
              <span className="font-medium">
                {project.plannedStartDate
                  ? formatDateLong(project.plannedStartDate)
                  : '待定'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
              <span>计划结束：</span>
              <span className="font-medium">
                {project.plannedEndDate
                  ? formatDateLong(project.plannedEndDate)
                  : '待定'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">项目说明</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">
              {project.description ?? '（暂无项目说明）'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Separator />

      <Tabs defaultValue="milestones" className="w-full">
        <TabsList>
          <TabsTrigger value="milestones">里程碑</TabsTrigger>
          <TabsTrigger value="documents">
            <FileText className="mr-1 h-3 w-3" /> 文档
          </TabsTrigger>
          <TabsTrigger value="team">
            <Users className="mr-1 h-3 w-3" /> 项目团队
          </TabsTrigger>
        </TabsList>
        <TabsContent value="milestones">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                <Link
                  href={`/projects/${id}/milestones`}
                  className="text-primary hover:underline"
                >
                  查看完整里程碑时间线 →
                </Link>
              </p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="documents">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                <Link
                  href={`/projects/${id}/documents`}
                  className="text-primary hover:underline"
                >
                  查看可下载的项目文档 →
                </Link>
              </p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="team">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                <Link
                  href={`/projects/${id}/team`}
                  className="text-primary hover:underline"
                >
                  查看项目团队成员 →
                </Link>
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}