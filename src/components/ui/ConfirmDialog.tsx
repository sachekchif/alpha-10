'use client';

import React from 'react';
import { Modal } from 'antd';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  danger,
  loading,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  /** State the consequence in plain words, e.g. "They will no longer be able to sign in." */
  message: React.ReactNode;
  confirmText: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /** Optional extra content such as a required reason field. */
  children?: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      title={title}
      centered
      width={420}
      okText={confirmText}
      cancelText={cancelText}
      okButtonProps={{
        danger,
        loading,
        style: danger ? undefined : { backgroundColor: '#961A1C' },
      }}
      cancelButtonProps={{ disabled: loading }}
      mask={{ closable: !loading }}
      closable={!loading}
      keyboard={!loading}
      onOk={() => void onConfirm()}
      onCancel={loading ? undefined : onCancel}
      destroyOnHidden
    >
      <div className="text-sm text-gray-600 dark:text-gray-300">{message}</div>
      {children && <div className="mt-4">{children}</div>}
    </Modal>
  );
}
