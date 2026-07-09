'use client';

import { useState } from 'react';
import { Upload, Button, message, Space, Typography } from 'antd';
import { InboxOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { apiPost } from '@/lib/api-client';

const { Dragger } = Upload;

interface DocumentUploaderProps {
  projectId: string;
  milestoneId?: string;
  templateCode?: string;
  onUploaded?: (fileId: string) => void;
}

/**
 * Drag-and-drop uploader that POSTs the file to the API's presigned-URL
 * endpoint. On success the API records a `File` row, kicks off ClamAV
 * scanning, and the resulting `fileId` is passed back to the parent for
 * attaching to a Document record.
 */
export function DocumentUploader({
  projectId,
  milestoneId,
  templateCode,
  onUploaded,
}: DocumentUploaderProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleBeforeUpload = async (file: UploadFile) => {
    if (!file) return false;
    setSubmitting(true);
    try {
      const res = await apiPost<{ data: { fileId: string } }>('/api/files/upload-url', {
        filename: file.name,
        sizeBytes: file.size,
        contentType: file.type,
        projectId,
        milestoneId,
        templateCode,
      });
      message.success(`已上传 ${file.name}，正在扫描病毒`);
      onUploaded?.(res.data.fileId);
    } catch (err) {
      message.error((err as Error).message ?? '上传失败');
    } finally {
      setSubmitting(false);
    }
    // Return false — we manage the upload manually via presigned URL.
    return false;
  };

  return (
    <Space direction="vertical" size={8} style={{ width: '100%' }}>
      <Dragger
        name="file"
        multiple={false}
        showUploadList={false}
        beforeUpload={handleBeforeUpload}
        disabled={submitting}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint" style={{ fontSize: 12 }}>
          支持 .docx / .xlsx / .pdf / .png，单文件最大 100MB
        </p>
      </Dragger>
      <Space>
        <SafetyCertificateOutlined style={{ color: '#52C41A' }} />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          上传后自动调用 ClamAV 病毒扫描；扫描通过后才会出现在交付物列表中。
        </Typography.Text>
      </Space>
      {submitting && (
        <Button loading type="text">
          正在上传…
        </Button>
      )}
    </Space>
  );
}