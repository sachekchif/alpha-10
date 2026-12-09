'use client';

import React from 'react';

import { useGetVaInflowsQuery, useGetVaTransfersQuery, useGetVirtualAccountQuery } from '@/auth/services/retailApi';
import { CopyField } from '@/components/ui/CopyField';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDateTime, formatNaira, humanizeEnum, transactionStatusLabel } from '@/lib/labels';
import { RecordsTable } from '../portfolio/RecordsTable';
import { errorMessage, isNotFound } from '../../useCustomer';

type Transfer = {
  id?: string;
  transactionRef?: string;
  destinationAccount?: string;
  destinationAccountName?: string;
  transferAmount?: number;
  narration?: string;
  status?: string;
  responseMessage?: string;
  createdAt?: string;
};

export function VirtualAccountCard({ userId }: { userId: string }) {
  const vaQ = useGetVirtualAccountQuery(userId);
  const inflowQ = useGetVaInflowsQuery(userId);
  const transferQ = useGetVaTransfersQuery({ id: userId, page: 1, pageSize: 5 });
  const va = vaQ.data?.data;
  const inflows = (Array.isArray(inflowQ.data?.data) ? inflowQ.data?.data : []) as unknown as Record<string, unknown>[];
  const td = transferQ.data?.data as { transfers?: Transfer[]; items?: Transfer[]; totalCount?: number } | undefined;
  const transfers = td?.transfers ?? td?.items ?? [];

  return (
    <SectionCard title="Virtual account" description="The account number this customer pays into to fund their wallet.">
      {vaQ.isError && isNotFound(vaQ.error) ? (
        <p className="text-sm text-gray-500">This customer has no virtual account yet.</p>
      ) : vaQ.isError ? (
        <ErrorState compact title="Could not load the virtual account" message={errorMessage(vaQ.error)} onRetry={() => void vaQ.refetch()} />
      ) : (
        <div className="space-y-6">
          <div className="space-y-4">
            <CopyField label="Account number" value={va?.vNuban} />
            <FieldGrid columns={3}>
              <Field label="Account name" value={va?.accountName} unavailable={vaQ.isLoading} />
              <Field label="Status" value={va?.status ? <StatusChip label={humanizeEnum(va.status)} tone={/active/i.test(va.status) ? 'success' : 'neutral'} /> : undefined} />
              <Field label="Single deposit limit" value={va?.singleDepositLimit ? formatNaira(va.singleDepositLimit) : undefined} />
              <Field label="Reference" value={va?.customerReference} mono />
              <Field label="Created" value={formatDateTime(va?.createdAt)} />
            </FieldGrid>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Payments received</h3>
            {inflowQ.isError ? (
              <ErrorState compact title="Could not load payments received" message={errorMessage(inflowQ.error)} onRetry={() => void inflowQ.refetch()} />
            ) : inflows.length === 0 ? (
              <p className="text-sm text-gray-500">{inflowQ.isLoading ? 'Loading…' : 'No payments have come in through this account.'}</p>
            ) : (
              <RecordsTable rows={inflows} />
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
              Transfers out{td?.totalCount ? ` (${td.totalCount})` : ''}
            </h3>
            {transferQ.isError ? (
              <ErrorState compact title="Could not load transfers" message={errorMessage(transferQ.error)} onRetry={() => void transferQ.refetch()} />
            ) : transfers.length === 0 ? (
              <p className="text-sm text-gray-500">{transferQ.isLoading ? 'Loading…' : 'No transfers out of this account.'}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs text-gray-500 dark:border-gray-800">
                      <th className="px-2 py-2 font-medium">To</th>
                      <th className="px-2 py-2 text-right font-medium">Amount</th>
                      <th className="px-2 py-2 font-medium">Status</th>
                      <th className="px-2 py-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.map((t, i) => {
                      const s = transactionStatusLabel(t.status);
                      return (
                        <tr key={t.id ?? i} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                          <td className="px-2 py-2">
                            <div className="text-gray-900 dark:text-gray-100">{t.destinationAccountName || 'Unnamed account'}</div>
                            <div className="font-mono text-xs text-gray-500">{t.destinationAccount}</div>
                          </td>
                          <td className="px-2 py-2 text-right font-medium">{formatNaira(t.transferAmount)}</td>
                          <td className="px-2 py-2">
                            <StatusChip label={s.label} tone={s.tone} />
                            {t.responseMessage && s.tone !== 'success' && <div className="mt-0.5 max-w-[200px] truncate text-xs text-gray-500" title={t.responseMessage}>{t.responseMessage}</div>}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-gray-600">{formatDateTime(t.createdAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
