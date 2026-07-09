import * as React from 'react';
import { Drawer, Form, Button, Space } from 'antd';
import type { DrawerProps, FormInstance } from 'antd';

export interface FormDrawerProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** AntD `Form.useForm()` instance from the caller. */
  form: FormInstance;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
  submitText?: string;
  cancelText?: string;
  width?: DrawerProps['width'];
  /** Disable the submit button while the submit is in-flight. */
  submitting?: boolean;
  children: React.ReactNode;
  destroyOnClose?: boolean;
  /** Optional extra footer content (left-aligned). */
  footerExtra?: React.ReactNode;
}

/**
 * FormDrawer — Side-drawer form pattern used across the dashboard.
 *
 *   - Wraps children in an AntD `Form` so all the standard validation
 *     rules (`rules={[{ required: true }]}`) work transparently.
 *   - Submit button calls `form.validateFields()` then `onSubmit`.
 *   - Closes automatically when the submit promise resolves cleanly.
 */
export function FormDrawer({
  open,
  onClose,
  title,
  form,
  onSubmit,
  submitText = '保存',
  cancelText = '取消',
  width = 560,
  submitting = false,
  children,
  destroyOnClose = true,
  footerExtra,
}: FormDrawerProps): React.ReactElement {
  const [internalSubmitting, setInternalSubmitting] = React.useState(false);
  const isSubmitting = submitting || internalSubmitting;

  const handleOk = async (): Promise<void> => {
    try {
      const values = await form.validateFields();
      const result = onSubmit(values);
      if (result instanceof Promise) {
        setInternalSubmitting(true);
        try {
          await result;
          form.resetFields();
          onClose();
        } finally {
          setInternalSubmitting(false);
        }
      } else {
        form.resetFields();
        onClose();
      }
    } catch {
      // AntD already surfaces validation errors via the form items.
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      width={width}
      destroyOnClose={destroyOnClose}
      extra={
        <Space>
          {footerExtra}
          <Button onClick={onClose} disabled={isSubmitting}>
            {cancelText}
          </Button>
          <Button type="primary" loading={isSubmitting} onClick={handleOk}>
            {submitText}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" disabled={isSubmitting}>
        {children}
      </Form>
    </Drawer>
  );
}