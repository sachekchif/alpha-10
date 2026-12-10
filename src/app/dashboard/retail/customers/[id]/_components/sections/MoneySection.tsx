'use client';

import React, { useState } from 'react';
import { Drawer } from 'antd';

import { useGetCashAccountsQuery } from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionCard } from '@/components/ui/SectionCard';
import { RecordsTable } from './portfolio/RecordsTable';
import { TransactionsTable } from './money/TransactionsTable';
import { VirtualAccountCard } from './money/VirtualAccountCard';
import { WalletCard } from './money/WalletCard';
import { errorMessage } from '../useCustomer';

/** Rows shown on the page; the rest are in the drawer so the sections below stay in reach. */
const CASH_PREVIEW = 3;

function CashAccounts({ userId }: { userId: string }) {
  const [showAll, setShowAll] = useState(false);
  const q = useGetCashAccountsQuery(userId);
  const rows = (Array.isArray(q.data?.data) ? q.data?.data : []) as unknown as Record<string, unknown>[];
  const shown = rows.map((r) => ({
    'Account name': r.accountName,
    'Account number': r.accountNumber,
    'Account type': r.accountType,
    'Fund account': r.fundAccountNo,
    'Account officer': r.accountOfficerName,
  })) as Record<string, unknown>[];
  return (
    <SectionCard
      title="Cash accounts"
      description="Investment cash accounts held for this customer at Symplus."
      actions={
        rows.length > CASH_PREVIEW && (
          <button type="button" className="btn-ink btn-ink--sm" onClick={() => setShowAll(true)}>
            View all ({rows.length})
          </button>
        )
      }
    >
      {q.isError ? (
        <ErrorState compact title="Could not load cash accounts" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">{q.isLoading ? 'Loading…' : 'No cash accounts yet.'}</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {rows.slice(0, CASH_PREVIEW).map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="min-w-0 truncate text-gray-900 dark:text-gray-100">{String(r.accountName ?? 'Unnamed account')}</span>
              <span className="shrink-0 font-mono text-xs text-gray-500">{String(r.accountNumber ?? '—')}</span>
            </li>
          ))}
        </ul>
      )}
      <Drawer open={showAll} onClose={() => setShowAll(false)} size={720} title={`Cash accounts (${rows.length})`}>
        <RecordsTable rows={shown} />
      </Drawer>
    </SectionCard>
  );
}

export function MoneySection({ userId }: { userId: string }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <WalletCard userId={userId} />
        <CashAccounts userId={userId} />
      </div>
      <VirtualAccountCard userId={userId} />
      <TransactionsTable userId={userId} />
    </div>
  );
}
