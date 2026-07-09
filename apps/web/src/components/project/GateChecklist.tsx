'use client';

import { List, Button, Tag, Upload, Space, Progress, Typography, Empty } from 'antd';
import { UploadOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import type { RequiredArtifact } from '@logicalis/shared-types';

type ArtifactStatus = 'pending' | 'in_review' | 'approved' | 'rejected';

interface GateArtifact extends RequiredArtifact {
  id?: string;
  status: ArtifactStatus;
  uploadedFileName?: string;
}

interface GateChecklistProps {
  gateCode: string;
  artifacts: GateArtifact[];
  onUpload?: (artifact: GateArtifact) => void;
  onApprove?: (artifact: GateArtifact) => void;
  onReject?: (artifact: GateArtifact) => void;
  readonly?: boolean;
}

export function GateChecklist({
  gateCode,
  artifacts,
  onUpload,
  onApprove,
  onReject,
  readonly,
}: GateChecklistProps) {
  const total = artifacts.length;
  const done = artifacts.filter((a) => a.status === 'approved').length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <Typography.Text strong>{gateCode} 必交文档</Typography.Text>
        <Typography.Text type="secondary">
          {done} / {total} 已通过
        </Typography.Text>
      </Space>
      <Progress
        percent={percent}
        format={() => `${done}/${total}`}
        status={percent === 100 ? 'success' : 'active'}
      />

      {artifacts.length === 0 ? (
        <Empty description="此交接门无需文档" />
      ) : (
        <List<GateArtifact>
          dataSource={artifacts}
          renderItem={(a) => {
            const actions: React.ReactNode[] = [];
            if (!readonly) {
              if (a.status === 'pending') {
                actions.push(
                  <Upload
                    key="upload"
                    maxCount={1}
                    beforeUpload={(file) => {
                      onUpload?.({ ...a, uploadedFileName: file.name });
                      return false;
                    }}
                  >
                    <Button icon={<UploadOutlined />} size="small">
                      上传
                    </Button>
                  </Upload>,
                );
              }
              if (a.status === 'in_review') {
                actions.push(
                  <Button
                    key="approve"
                    type="primary"
                    size="small"
                    onClick={() => onApprove?.(a)}
                  >
                    审批通过
                  </Button>,
                );
                actions.push(
                  <Button key="reject" danger size="small" onClick={() => onReject?.(a)}>
                    驳回
                  </Button>,
                );
              }
            }
            if (a.status === 'approved') {
              actions.push(
                <Tag key="ok" color="green" icon={<CheckCircleOutlined />}>
                  已通过
                </Tag>,
              );
            }
            if (a.status === 'in_review') {
              actions.push(
                <Tag key="review" color="blue" icon={<ClockCircleOutlined />}>
                  审批中
                </Tag>,
              );
            }
            if (a.status === 'rejected') {
              actions.push(<Tag key="reject" color="red">已驳回</Tag>);
            }

            return (
              <List.Item actions={actions}>
                <List.Item.Meta
                  title={
                    <Space>
                      <Typography.Text strong>{a.name}</Typography.Text>
                      {a.required && <Tag color="orange">必交</Tag>}
                      {a.uploadedFileName && (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          📎 {a.uploadedFileName}
                        </Typography.Text>
                      )}
                    </Space>
                  }
                  description={
                    <Space size="small" wrap>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        模板编号: {a.templateCode}
                      </Typography.Text>
                      {a.notes && (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          · {a.notes}
                        </Typography.Text>
                      )}
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      )}
    </Space>
  );
}