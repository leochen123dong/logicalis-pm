'use client';

import { Form, Input, InputNumber, DatePicker, Select, Row, Col } from 'antd';
import type { OpportunityCreateInput, OpportunityStage } from '@logicalis/shared-types';
import { OPPORTUNITY_STAGES } from '@logicalis/shared-types';

interface OpportunityFormProps {
  initialValues?: Partial<OpportunityCreateInput> & { stage?: OpportunityStage };
  customers?: Array<{ id: string; name: string }>;
  onSubmit: (values: OpportunityCreateInput) => void;
}

const STAGE_LABEL: Record<OpportunityStage, string> = {
  lead: '线索',
  qualified: '资格确认',
  proposal: '提案',
  negotiation: '谈判',
  won: '中标',
  lost: '失标',
};

export function OpportunityForm({ initialValues, customers = [], onSubmit }: OpportunityFormProps) {
  const [form] = Form.useForm<OpportunityCreateInput & { stage?: OpportunityStage }>();

  return (
    <Form<OpportunityCreateInput & { stage?: OpportunityStage }>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={onSubmit}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            label="商机名称"
            name="name"
            rules={[{ required: true, message: '请输入商机名称' }]}
          >
            <Input placeholder="例如：XX 集团园区网络升级" maxLength={200} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            label="客户"
            name="customerId"
            rules={[{ required: true, message: '请选择客户' }]}
          >
            <Select
              showSearch
              placeholder="选择客户"
              optionFilterProp="label"
              options={customers.map((c) => ({ value: c.id, label: c.name }))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item
            label="预计金额（分）"
            name="amountCents"
            rules={[{ required: true, message: '请输入金额' }]}
          >
            <InputNumber<number>
              style={{ width: '100%' }}
              min={0}
              step={1}
              formatter={(v) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => Number((v ?? '').replace(/[^\d]/g, ''))}
              placeholder="金额（单位：分）"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item label="币种" name="currency" initialValue="CNY">
            <Select
              options={[
                { value: 'CNY', label: '人民币 CNY' },
                { value: 'USD', label: '美元 USD' },
                { value: 'EUR', label: '欧元 EUR' },
                { value: 'HKD', label: '港币 HKD' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item label="预计成交日" name="expectedCloseDate">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item label="当前阶段" name="stage" initialValue="lead">
            <Select
              options={OPPORTUNITY_STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="商机来源" name="source">
            <Input placeholder="例如：客户介绍、招投标" maxLength={100} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item label="备注" name="notes">
        <Input.TextArea rows={3} maxLength={5000} showCount />
      </Form.Item>
    </Form>
  );
}