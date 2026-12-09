'use client';

import React, { useState } from 'react';
import { message } from 'antd';

import { useApproveKycMutation, useRejectKycMutation } from '@/auth/services/retailApi';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { errorMessage } from '@/lib/apiError';
import { ReasonDialog } from './ReasonDialog';

/**
 * Approve and reject buttons for a customer's whole KYC, each behind a confirmation.
 * Renders nothing unless the KYC is pending. `onDone` runs after a successful decision.
 */
export function KycDecision({ userId, status, onDone }: { userId: string; status?: string; onDone?: () => void }) {
  const [approve, { isLoading: approving }] = useApproveKycMutation();
  const [reject, { isLoading: rejecting }] = useRejectKycMutation();
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [toast, holder] = message.useMessage();

  if (status !== 'Pending') return <>{holder}</>;

  return (
    <>
      {holder}
      <button type="button" onClick={() => setAction('reject')} className="cursor-pointer rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50">
        Reject KYC
      </button>
      <button type="button" onClick={() => setAction('approve')} className="cursor-pointer rounded-md bg-gray-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800">
        Approve KYC
      </button>
      <ConfirmDialog
        open={action === 'approve'}
        title="Approve this customer's KYC?"
        message="They will be marked as verified and can use the services their KYC level allows."
        confirmText="Approve KYC"
        loading={approving}
        onCancel={() => setAction(null)}
        onConfirm={async () => {
          try {
            await approve(userId).unwrap();
            toast.success('KYC approved.');
            setAction(null);
            onDone?.();
          } catch (e) {
            toast.error(errorMessage(e) || 'Could not approve KYC.');
          }
        }}
      />
      <ReasonDialog
        open={action === 'reject'}
        title="Reject this customer's KYC?"
        message="They will need to correct their details and submit again."
        confirmText="Reject KYC"
        loading={rejecting}
        onCancel={() => setAction(null)}
        onSubmit={async (remarks) => {
          try {
            await reject({ id: userId, body: { remarks } }).unwrap();
            toast.success('KYC rejected.');
            setAction(null);
            onDone?.();
          } catch (e) {
            toast.error(errorMessage(e) || 'Could not reject KYC.');
          }
        }}
      />
    </>
  );
}
