'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Card, Space, Button, Typography, message } from 'antd';
import { OpportunityForm } from '@/components/opportunity/OpportunityForm';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { apiPost } from '@/lib/api-client';
import type { OpportunityCreateInput } from '@logicalis/shared-types';

export default function NewOpportunityPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (values: OpportunityCreateInput) => {
    setSubmitting(true);
    try {
      const res = await apiPost<{ data: { id: string } }>('/api/opportunities', values);
      message.success('商机已创建');
      router.push(`/opportunities/${res.data.id}`);
    } catch (err) {
      message.error((err as Error).message ?? '创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '商机管理', href: '/opportunities' },
          { label: '新建商机' },
        ]}
      />
      <Card>
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          新建商机
        </Typography.Title>
        <OpportunityForm onSubmit={onSubmit} customers={[]} />
        <Space style={{ marginTop: 16 }}>
          <Button onClick={() => router.back()}>取消</Button>
          <Button form="opp-form" type="primary" loading={submitting} onClick={() => document.querySelector<HTMLFormElement>('form')?.requestSubmit()}>
            保存
          </Button>
        </Space>
      </Card>
    </Space>
  );
}