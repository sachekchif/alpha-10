'use client';

import React, { useState } from 'react';
import { Modal, message } from 'antd';

import { useUpdateSymplusCustomerMutation, type UpdateSymplusRetailCustomerRequest } from '@/auth/services/retailApi';
import { errorMessage } from '../../useCustomer';

const FIELDS: { key: keyof UpdateSymplusRetailCustomerRequest; label: string }[] = [
  { key: 'employerName', label: 'Employer' },
  { key: 'jobTitle', label: 'Job title' },
  { key: 'alternateEmail', label: 'Alternate email' },
  { key: 'alternatePhoneNumber', label: 'Alternate phone' },
  { key: 'addressStreet', label: 'Street address' },
  { key: 'addressCity', label: 'City' },
  { key: 'addressState', label: 'State' },
  { key: 'addressCountry', label: 'Country' },
];

type Form = Partial<Record<keyof UpdateSymplusRetailCustomerRequest, string>>;

/** Edits a few Symplus profile fields. Only fields the person changed are sent, so a blank never overwrites data. */
export function EditSymplusModal({
  userId,
  open,
  initial,
  onClose,
  onSaved,
}: {
  userId: string;
  open: boolean;
  initial: Form;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<Form>(initial);
  const [save, { isLoading }] = useUpdateSymplusCustomerMutation();
  const [toast, holder] = message.useMessage();

  const changed = Object.fromEntries(
    FIELDS.map((f) => [f.key, (form[f.key] ?? '').trim()] as const).filter(([k, v]) => v !== '' && v !== (initial[k] ?? '').trim()),
  ) as UpdateSymplusRetailCustomerRequest;
  const hasChanges = Object.keys(changed).length > 0;

  const submit = async () => {
    try {
      await save({ id: userId, body: changed }).unwrap();
      toast.success('Symplus profile updated.');
      onSaved();
      onClose();
    } catch (e) {
      toast.error(errorMessage(e) || 'Could not update the Symplus profile.');
    }
  };

  return (
    <Modal
      open={open}
      title="Edit Symplus profile"
      okText="Save to Symplus"
      okButtonProps={{ disabled: !hasChanges, loading: isLoading, style: hasChanges ? { backgroundColor: '#961A1C' } : undefined }}
      cancelButtonProps={{ disabled: isLoading }}
      onOk={() => void submit()}
      onCancel={isLoading ? undefined : onClose}
      destroyOnHidden
      centered
    >
      {holder}
      <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
        This changes the customer&apos;s profile in Symplus, not only here. Only the fields you change are sent.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="text-xs text-gray-500">
            {f.label}
            <input
              value={form[f.key] ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900 focus:border-[#961A1C] focus:outline-none focus:ring-1 focus:ring-[#961A1C] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </label>
        ))}
      </div>
    </Modal>
  );
}
