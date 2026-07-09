'use client';

import { Modal, Select, Input, Form, Typography, Alert } from 'antd';
import { OPPORTUNITY_STAGES, type OpportunityStage } from '@logicalis/shared-types';

const STAGE_LABEL: Record<OpportunityStage, string> = {
  lead: '线索',
  qualified: '资格确认',
  proposal: '提案',
  negotiation: '谈判',
  won: '中标',
  lost: '失标',
};

interface StageTransitionModalProps {
  open: boolean;
  currentStage: OpportunityStage;
  onCancel: () => void;
  onConfirm: (nextStage: OpportunityStage, lostReason?: string) => void;
  loading?: boolean;
}

export function StageTransitionModal({
  open,
  currentStage,
  onCancel,
  onConfirm,
  loading,
}: StageTransitionModalProps) {
  const [form] = Form.useForm<{ nextStage: OpportunityStage; lostReason?: string }>();
  const nextStage = Form.useWatch('nextStage', form);

  const handleOk = async () => {
    const values = await form.validateFields();
    onConfirm(values.nextStage, values.lostReason);
  };

  return (
    <Modal
      title="推进商机阶段"
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText="确认"
      cancelText="取消"
      confirmLoading={loading}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item
          label="目标阶段"
          name="nextStage"
          rules={[{ required: true, message: '请选择目标阶段' }]}
          initialValue={currentStage}
        >
          <Select
            options={OPPORTUNITY_STAGES.map((s) => ({
              value: s,
              label: STAGE_LABEL[s],
            }))}
          />
        </Form.Item>

        {nextStage === 'lost' && (
          <Form.Item
            label="失标原因"
            name="lostReason"
            rules={[{ required: true, message: '请填写失标原因' }]}
          >
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="例如：客户预算不足" />
          </Form.Item>
        )}

        {nextStage === 'won' && (
          <Alert
            type="success"
            showIcon
            message="中标后将自动创建项目（Project G1 交接门）"
            style={{ marginTop: 8 }}
          />
        )}
        <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
          阶段变更会同步通知客户经理，并在审计日志中留痕。
        </Typography.Paragraph>
      </Form>
    </Modal>
  );
}