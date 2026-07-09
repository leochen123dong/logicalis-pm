'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Descriptions, Space, Tag, Typography, Button, Skeleton, Result } from 'antd';
import type { Opportunity, OpportunityStage } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { StageTransitionModal } from '@/components/opportunity/StageTransitionModal';
import { formatCurrency, formatDate } from '@/lib/format';
import { apiGet, apiPatch } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

const STAGE_LABEL: Record<OpportunityStage, string> = {
  lead: '线索',
  qualified: '资格确认',
  proposal: '提案',
  negotiation: '谈判',
  won: '中标',
  lost: '失标',
};

export default function OpportunityDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [transitionOpen, setTransitionOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['opportunity', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Opportunity }>(`/api/opportunities/${id}`);
      return res.data;
    },
  });

  const transitionMutation = useMutation({
    mutationFn: async ({ nextStage, lostReason }: { nextStage: OpportunityStage; lostReason?: string }) =>
      apiPatch<{ data: Opportunity }>(`/api/opportunities/${id}`, {
        stage: nextStage,
        lostReason,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['opportunity', id] });
      qc.invalidateQueries({ queryKey: ['opportunities'] });
      setTransitionOpen(false);
    },
  });

  if (isLoading) {
    return (
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Skeleton active />
      </Space>
    );
  }
  if (isError || !data) {
    return <Result status="404" title="商机不存在" />;
  }

  const opp = data;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '商机管理', href: '/opportunities' },
          { label: opp.name },
        ]}
      />

      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <div>
          <Typography.Text type="secondary">{opp.id.slice(0, 8)}</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {opp.name}
          </Typography.Title>
        </div>
        <Space>
          <Tag color="blue">{STAGE_LABEL[opp.stage]}</Tag>
          <Button type="primary" onClick={() => setTransitionOpen(true)}>
            推进阶段
          </Button>
        </Space>
      </Space>

      <Card>
        <Descriptions column={2}>
          <Descriptions.Item label="客户">{opp.customerId.slice(0, 8)}</Descriptions.Item>
          <Descriptions.Item label="负责人">{opp.ownerUserId.slice(0, 8)}</Descriptions.Item>
          <Descriptions.Item label="金额">
            {formatCurrency(opp.amountCents, opp.currency)}
          </Descriptions.Item>
          <Descriptions.Item label="预计成交">
            {opp.expectedCloseDate ? formatDate(opp.expectedCloseDate) : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{formatDate(opp.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="最后更新">{formatDate(opp.updatedAt)}</Descriptions.Item>
          {opp.lostReason && (
            <Descriptions.Item label="失标原因" span={2}>
              {opp.lostReason}
            </Descriptions.Item>
          )}
          {opp.notes && (
            <Descriptions.Item label="备注" span={2}>
              {opp.notes}
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <StageTransitionModal
        open={transitionOpen}
        currentStage={opp.stage}
        onCancel={() => setTransitionOpen(false)}
        onConfirm={(nextStage, lostReason) => transitionMutation.mutate({ nextStage, lostReason })}
        loading={transitionMutation.isPending}
      />
    </Space>
  );
}