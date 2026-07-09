'use client';

import { useMemo } from 'react';
import { Space, Typography, Tag } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { OPPORTUNITY_STAGES } from '@logicalis/shared-types';
import type { OpportunityStage } from '@logicalis/shared-types';
import { apiGet } from '@/lib/api-client';
import { OpportunityCard, type OpportunityCardData } from './OpportunityCard';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';

const STAGE_LABEL: Record<OpportunityStage, string> = {
  lead: '线索',
  qualified: '资格确认',
  proposal: '提案',
  negotiation: '谈判',
  won: '中标',
  lost: '失标',
};

export function PipelineBoard() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['opportunities'],
    queryFn: async () => {
      const res = await apiGet<{ data: OpportunityCardData[] }>('/api/opportunities');
      return res.data;
    },
  });

  const byStage = useMemo<Record<OpportunityStage, OpportunityCardData[]>>(() => {
    const empty = OPPORTUNITY_STAGES.reduce(
      (acc, s) => ({ ...acc, [s]: [] as OpportunityCardData[] }),
      {} as Record<OpportunityStage, OpportunityCardData[]>,
    );
    if (!data) return empty;
    for (const opp of data) {
      empty[opp.stage].push(opp);
    }
    return empty;
  }, [data]);

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, minmax(240px, 1fr))',
        gap: 16,
        overflowX: 'auto',
        paddingBottom: 8,
      }}
    >
      {OPPORTUNITY_STAGES.map((stage) => {
        const items = byStage[stage];
        const totalAmount = items.reduce((sum, o) => sum + o.amountCents, 0);
        return (
          <div
            key={stage}
            style={{
              background: '#F5F7FA',
              borderRadius: 8,
              padding: 12,
              minHeight: 400,
            }}
          >
            <Space
              direction="horizontal"
              style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }}
            >
              <Typography.Text strong>{STAGE_LABEL[stage]}</Typography.Text>
              <Tag color={items.length > 0 ? 'blue' : 'default'}>{items.length}</Tag>
            </Space>
            {items.length > 0 && (
              <Typography.Text
                type="secondary"
                style={{ fontSize: 11, display: 'block', marginBottom: 8 }}
              >
                {(totalAmount / 100).toLocaleString('zh-CN', { style: 'currency', currency: 'CNY' })}
              </Typography.Text>
            )}
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              {items.map((o) => (
                <OpportunityCard key={o.id} opp={o} />
              ))}
            </Space>
          </div>
        );
      })}
    </div>
  );
}