'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Card, Form, Input, InputNumber, DatePicker, Select, Space, Button, Typography, message, Row, Col } from 'antd';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { apiPost } from '@/lib/api-client';
import type { ProjectCreateInput } from '@logicalis/shared-types';

export default function NewProjectPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const onFinish = async (values: ProjectCreateInput & { plannedRange?: [string, string] }) => {
    setSubmitting(true);
    try {
      const { plannedRange, ...rest } = values;
      const payload: ProjectCreateInput = {
        ...rest,
        plannedStartDate: plannedRange?.[0] ? new Date(plannedRange[0]) : undefined,
        plannedEndDate: plannedRange?.[1] ? new Date(plannedRange[1]) : undefined,
      };
      const res = await apiPost<{ data: { id: string } }>('/api/projects', payload);
      message.success('项目已创建');
      router.push(`/projects/${res.data.id}`);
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
          { label: '项目管理', href: '/projects' },
          { label: '新建项目' },
        ]}
      />
      <Card>
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          新建项目
        </Typography.Title>
        <Form<ProjectCreateInput & { plannedRange?: [string, string] }>
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ currency: 'CNY' }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="项目编号"
                name="code"
                rules={[
                  { required: true, message: '请输入项目编号' },
                  { pattern: /^[A-Z0-9-]+$/, message: '只能包含大写字母、数字、短横线' },
                ]}
              >
                <Input placeholder="例如：PRJ-2026-001" maxLength={40} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="项目名称"
                name="name"
                rules={[{ required: true, message: '请输入项目名称' }]}
              >
                <Input maxLength={200} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="客户"
                name="customerId"
                rules={[{ required: true, message: '请选择客户' }]}
              >
                <Select showSearch placeholder="选择客户" options={[]} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="项目经理" name="pmUserId">
                <Select showSearch placeholder="选择 PM" options={[]} allowClear />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label="合同金额（分）" name="contractAmountCents">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="币种" name="currency">
                <Select
                  options={[
                    { value: 'CNY', label: '人民币 CNY' },
                    { value: 'USD', label: '美元 USD' },
                    { value: 'EUR', label: '欧元 EUR' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="计划起止" name="plannedRange">
                <DatePicker.RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="项目描述" name="description">
            <Input.TextArea rows={4} maxLength={10000} showCount />
          </Form.Item>

          <Space>
            <Button onClick={() => router.back()}>取消</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              创建项目
            </Button>
          </Space>
        </Form>
      </Card>
    </Space>
  );
}