'use client';

import { Download, FileText } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Document, DocumentStatus } from '@logicalis/shared-types';
import { formatDate } from '@/lib/format';

interface DocumentListProps {
  documents: Document[];
  loading?: boolean;
  /** Customer-only view: download endpoint hits a signed-URL API. */
  onDownload?: (doc: Document) => void;
}

const STATUS_LABEL: Record<DocumentStatus, string> = {
  draft: '草稿',
  pending_review: '待审批',
  approved: '已批准',
  rejected: '已驳回',
  archived: '已归档',
};

const STATUS_VARIANT: Record<
  DocumentStatus,
  'default' | 'secondary' | 'destructive' | 'success' | 'warning'
> = {
  draft: 'secondary',
  pending_review: 'warning',
  approved: 'success',
  rejected: 'destructive',
  archived: 'secondary',
};

function formatSize(bytes?: number) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentList({
  documents,
  loading,
  onDownload,
}: DocumentListProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">该项目暂无对外可见的文档。</p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>文档名称</TableHead>
          <TableHead>状态</TableHead>
          <TableHead>版本</TableHead>
          <TableHead>更新时间</TableHead>
          <TableHead>大小</TableHead>
          <TableHead className="w-16" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((doc) => (
          <TableRow key={doc.id}>
            <TableCell>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="font-medium">{doc.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {doc.templateCode}
                  </div>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANT[doc.status]}>
                {STATUS_LABEL[doc.status]}
              </Badge>
            </TableCell>
            <TableCell className="font-mono text-xs">{doc.version}</TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {formatDate(doc.updatedAt)}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {formatSize(doc.sizeBytes)}
            </TableCell>
            <TableCell>
              <Button
                size="sm"
                variant="ghost"
                disabled={doc.status !== 'approved'}
                onClick={() => onDownload?.(doc)}
              >
                <Download className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}