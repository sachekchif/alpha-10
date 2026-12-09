'use client';

import React, { useState } from 'react';
import { message } from 'antd';

import { useActivateWalletMutation, useGetWalletQuery, useSuspendWalletMutation } from '@/auth/services/retailApi';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyField } from '@/components/ui/CopyField';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDateTime, formatNaira, humanizeEnum } from '@/lib/labels';
import { errorMessage, isNotFound } from '../../useCustomer';

export function WalletCard({ userId }: { userId: string }) {
  const q = useGetWalletQuery(userId);
  const [suspend, { isLoading: suspending }] = useSuspendWalletMutation();
  const [activate, { isLoading: activating }] = useActivateWalletMutation();
  const [confirm, setConfirm] = useState<'suspend' | 'activate' | null>(null);
  const [toast, holder] = message.useMessage();
  const w = q.data?.data;
  const suspended = w?.isSuspended || /suspend/i.test(w?.status ?? '');

  const act = async () => {
    try {
      if (confirm === 'suspend') await suspend(userId).unwrap();
      else await activate(userId).unwrap();
      toast.success(confirm === 'suspend' ? 'Wallet suspended.' : 'Wallet activated.');
      setConfirm(null);
    } catch (e) {
      toast.error(errorMessage(e) || 'That did not go through.');
    }
  };

  const noWallet = q.isError && isNotFound(q.error);

  return (
    <SectionCard
      title="Wallet"
      actions={
        w && (
          <button
            type="button"
            onClick={() => setConfirm(suspended ? 'activate' : 'suspend')}
            className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium ${
              suspended ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50' : 'border-red-300 text-red-700 hover:bg-red-50'
            }`}
          >
            {suspended ? 'Activate wallet' : 'Suspend wallet'}
          </button>
        )
      }
    >
      {holder}
      {noWallet ? (
        <p className="text-sm text-gray-500">This customer has no wallet yet.</p>
      ) : q.isError ? (
        <ErrorState compact title="Could not load the wallet" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <div className="space-y-4">
          <CopyField label="Wallet number" value={w?.walletNumber ?? w?.accountNumber} />
          <FieldGrid columns={3}>
            <Field label="Balance" value={w ? formatNaira(w.balance) : undefined} unavailable={q.isLoading} />
            <Field label="Status" value={w ? <StatusChip label={humanizeEnum(w.status) || 'Unknown'} tone={suspended ? 'danger' : 'success'} /> : undefined} />
            <Field label="Currency" value={w?.currency} />
            <Field label="Created" value={formatDateTime(w?.createdAt)} />
          </FieldGrid>
        </div>
      )}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'suspend' ? 'Suspend this wallet?' : 'Activate this wallet?'}
        message={
          confirm === 'suspend'
            ? 'The customer will not be able to move money in or out of the wallet until it is activated again.'
            : 'The customer will be able to use the wallet again.'
        }
        confirmText={confirm === 'suspend' ? 'Suspend wallet' : 'Activate wallet'}
        danger={confirm === 'suspend'}
        loading={suspending || activating}
        onConfirm={act}
        onCancel={() => setConfirm(null)}
      />
    </SectionCard>
  );
}
