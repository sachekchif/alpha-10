'use client';

import React, { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

/** A rejection always needs a written reason, which the customer or an auditor may later read. */
export function ReasonDialog({
  open,
  title,
  message,
  confirmText,
  loading,
  onSubmit,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmText: string;
  loading?: boolean;
  onSubmit: (reason: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const missing = reason.trim() === '';

  return (
    <ConfirmDialog
      open={open}
      title={title}
      message={message}
      confirmText={confirmText}
      danger
      loading={loading}
      onCancel={() => {
        setReason('');
        setTouched(false);
        onCancel();
      }}
      onConfirm={async () => {
        if (missing) {
          setTouched(true);
          return;
        }
        await onSubmit(reason.trim());
        setReason('');
        setTouched(false);
      }}
    >
      <label className="mt-3 block text-xs font-medium text-gray-600">
        Reason (required)
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          aria-invalid={touched && missing}
          className={`mt-1 block w-full rounded-md border px-2 py-1.5 text-sm text-gray-900 dark:bg-gray-800 dark:text-gray-100 ${touched && missing ? 'border-red-400' : 'border-gray-300 dark:border-gray-700'}`}
        />
        {touched && missing && <span className="mt-1 block text-xs text-red-600">Write a reason before rejecting.</span>}
      </label>
    </ConfirmDialog>
  );
}
