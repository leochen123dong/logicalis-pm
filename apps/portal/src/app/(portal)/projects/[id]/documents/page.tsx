import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { DocumentList } from '@/components/project/DocumentList';
import { apiRequest, ApiError } from '@/lib/api-client';
import type { Document } from '@logicalis/shared-types';

export const metadata = { title: '项目文档' };

type Props = { params: Promise<{ id: string }> };

async function fetchDocuments(projectId: string): Promise<Document[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<Document[]>(
      `/portal/projects/${projectId}/documents`,
      { token, cookie },
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    throw err;
  }
}

export default async function DocumentsPage({ params }: Props) {
  const { id } = await params;
  const docs = await fetchDocuments(id);
  if (!docs) notFound();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href={`/projects/${id}`}>
          <ArrowLeft className="h-4 w-4" />
          返回项目详情
        </Link>
      </Button>

      <PageHeader
        title="项目文档"
        description="仅显示经项目负责人批准可对外分享的文档。"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">可下载文档</CardTitle>
        </CardHeader>
        <CardContent>
          <DocumentList documents={docs} />
        </CardContent>
      </Card>
    </div>
  );
}