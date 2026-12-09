'use client';

import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

import {
  useGetSymplusNetworthQuery,
  useGetSymplusPositionQuery,
  usePullSymplusUserQuery,
} from '@/auth/services/retailApi';
import { CopyField } from '@/components/ui/CopyField';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDate, formatDateTime, formatNaira, humanizeEnum } from '@/lib/labels';
import { errorMessage } from '../../useCustomer';
import { EditSymplusModal } from './EditSymplusModal';
import { isYes } from './portfolioData';

type SymplusCustomer = Record<string, string | null | undefined>;

export function SymplusPanel({ userId }: { userId: string }) {
  const userQ = usePullSymplusUserQuery(userId);
  const networthQ = useGetSymplusNetworthQuery(userId);
  const positionQ = useGetSymplusPositionQuery(userId);
  const [editing, setEditing] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const customer = ((userQ.data?.data as { GetCRCSCustomerByID?: SymplusCustomer[] } | undefined)?.GetCRCSCustomerByID?.[0]) as SymplusCustomer | undefined;
  const modules = networthQ.data?.data?.positions ?? [];
  const positions = positionQ.data?.data?.positions ?? [];
  const shown = showAll ? positions : positions.slice(0, 8);

  const refreshing = userQ.isFetching || networthQ.isFetching || positionQ.isFetching;
  const refreshAll = () => {
    void userQ.refetch();
    void networthQ.refetch();
    void positionQ.refetch();
  };
  const synced = Math.max(userQ.fulfilledTimeStamp ?? 0, networthQ.fulfilledTimeStamp ?? 0, positionQ.fulfilledTimeStamp ?? 0);
  const allFailed = userQ.isError && networthQ.isError && positionQ.isError;

  return (
    <SectionCard
      title="Symplus"
      description={synced ? `Synced from Symplus ${formatDateTime(new Date(synced).toISOString())}` : 'Synced from Symplus'}
      actions={
        <>
          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={!customer}
            className="cursor-pointer rounded-md bg-gray-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Edit profile
          </button>
        </>
      }
    >
      {allFailed ? (
        <ErrorState
          compact
          title="Symplus is not responding"
          message={errorMessage(userQ.error)}
          onRetry={refreshAll}
        />
      ) : (
        <div className="space-y-6">
          {userQ.isError ? (
            <ErrorState compact title="Could not load the Symplus profile" message={errorMessage(userQ.error)} onRetry={() => void userQ.refetch()} />
          ) : (
            <div className="space-y-4">
              <CopyField label="Symplus customer ID" value={customer?.customer_id} />
              <FieldGrid columns={3}>
                <Field label="Name on Symplus" value={customer?.customer_name} unavailable={userQ.isLoading} />
                <Field label="Customer type" value={humanizeEnum(customer?.customer_type) || undefined} />
                <Field label="Care officer" value={customer?.care_officer} />
                <Field label="KYC on Symplus" value={customer?.kyc_status ? <StatusChip label={humanizeEnum(customer.kyc_status)} tone={isYes(customer.kyc_completed) ? 'success' : 'warning'} /> : undefined} />
                <Field label="Blacklisted" value={customer ? <StatusChip label={isYes(customer.is_blacklisted_yesno) ? 'Yes' : 'No'} tone={isYes(customer.is_blacklisted_yesno) ? 'danger' : 'neutral'} /> : undefined} />
                <Field label="Staff" value={customer ? (isYes(customer.is_staff_yesno) ? 'Yes' : 'No') : undefined} />
                <Field label="Email" value={customer?.email_address} />
                <Field label="Phone" value={customer?.phone_numbers} />
                <Field label="Created on Symplus" value={customer?.created_on ? formatDate(customer.created_on) : undefined} />
              </FieldGrid>
            </div>
          )}

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Net worth by product line</h3>
            {networthQ.isError ? (
              <ErrorState compact title="Net worth is unavailable" message={errorMessage(networthQ.error)} onRetry={() => void networthQ.refetch()} />
            ) : modules.length === 0 ? (
              <p className="text-sm text-gray-500">{networthQ.isLoading ? 'Loading…' : 'Symplus reports no balances.'}</p>
            ) : (
              <table className="w-full text-left text-sm">
                <tbody>
                  {modules.map((m, i) => (
                    <tr key={`${m.module_name}-${i}`} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                      <td className="py-2 text-gray-700 dark:text-gray-300">{humanizeEnum(m.module_name) || 'Other'}<span className="ml-2 text-xs text-gray-500">{m.currency_id}</span></td>
                      <td className="py-2 text-right font-medium text-gray-900 dark:text-white">{m.currency_id && m.currency_id !== 'NGN' ? `${m.currency_id} ${(m.net_worth_amount ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : formatNaira(m.net_worth_amount)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="pt-2 font-semibold text-gray-900 dark:text-white">Total in naira</td>
                    <td className="pt-2 text-right font-semibold text-gray-900 dark:text-white">{formatNaira(networthQ.data?.data?.netWorthAmount)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Positions{positions.length ? ` (${positions.length})` : ''}</h3>
            {positionQ.isError ? (
              <ErrorState compact title="Positions are unavailable" message={errorMessage(positionQ.error)} onRetry={() => void positionQ.refetch()} />
            ) : positions.length === 0 ? (
              <p className="text-sm text-gray-500">{positionQ.isLoading ? 'Loading…' : 'No positions reported.'}</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-xs text-gray-500 dark:border-gray-800">
                        <th className="px-2 py-2 font-medium">Product</th>
                        <th className="px-2 py-2 font-medium">Account</th>
                        <th className="px-2 py-2 text-right font-medium">Balance</th>
                        <th className="px-2 py-2 text-right font-medium">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((p, i) => (
                        <tr key={`${p.account_id}-${i}`} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                          <td className="px-2 py-2 text-gray-900 dark:text-gray-100">{p.product_name || p.product_id}</td>
                          <td className="px-2 py-2 font-mono text-xs text-gray-500">{p.account_id}</td>
                          <td className="px-2 py-2 text-right">{p.current_balance?.toLocaleString('en-NG')}</td>
                          <td className="px-2 py-2 text-right font-medium">{formatNaira(p.current_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {positions.length > 8 && (
                  <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-2 cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">
                    {showAll ? 'Show fewer' : `Show all ${positions.length}`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {customer && (
        <EditSymplusModal
          key={editing ? 'open' : 'closed'}
          userId={userId}
          open={editing}
          initial={{
            jobTitle: customer.customer_job_title ?? '',
            addressStreet: customer.customer_address ?? '',
            addressCity: customer.customer_city ?? '',
            addressState: customer.customer_state ?? '',
            addressCountry: customer.customer_country ?? '',
          }}
          onClose={() => setEditing(false)}
          onSaved={() => void userQ.refetch()}
        />
      )}
    </SectionCard>
  );
}
