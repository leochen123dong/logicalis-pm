'use client';

import { Card, Tag, Space, Typography } from 'antd';
import Link from 'next/link';
import type { OpportunityStage } from '@logicalis/shared-types';
import { formatCurrency, formatDate } from '@/lib/format';

const STAGE_LABEL: Record<OpportunityStage, string> = {
  lead: '线索',
  qualified: '资格确认',
  proposal: '提案',
  negotiation: '谈判',
  won: '中标',
  lost: '失标',
};

const STAGE_COLOR: Record<OpportunityStage, string> = {
  lead: 'default',
  qualified: 'blue',
  proposal: 'cyan',
  negotiation: 'gold',
  won: 'green',
  lost: 'red',
};

export interface OpportunityCardData {
  id: string;
  name: string;
  customerName: string;
  amountCents: number;
  currency?: string;
  stage: OpportunityStage;
  ownerName: string;
  expectedCloseDate?: string | null;
}

export function OpportunityCard({ opp }: { opp: OpportunityCardData }) {
  return (
    <Link href={`/opportunities/${opp.id}`} style={{ display: 'block' }}>
      <Card size="small" hoverable styles={{ body: { padding: 12 } }}>
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Text strong style={{ fontSize: 13 }}>
              {opp.name}
            </Typography.Text>
            <Tag color={STAGE_COLOR[opp.stage]} style={{ marginInlineEnd: 0 }}>
              {STAGE_LABEL[opp.stage]}
            </Tag>
          </Space>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {opp.customerName}
          </Typography.Text>
          <Typography.Text style={{ color: '#0050B3', fontWeight: 600 }}>
            {formatCurrency(opp.amountCents, opp.currency ?? 'CNY')}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {opp.ownerName}
            {opp.expectedCloseDate ? ` · 预计 ${formatDate(opp.expectedCloseDate)}` : ''}
          </Typography.Text>
        </Space>
      </Card>
    </Link>
  );
}