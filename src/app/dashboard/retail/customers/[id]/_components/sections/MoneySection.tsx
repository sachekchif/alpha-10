'use client';

import React from 'react';

import { useGetCashAccountsQuery } from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionCard } from '@/components/ui/SectionCard';
import { RecordsTable } from './portfolio/RecordsTable';
import { TransactionsTable } from './money/TransactionsTable';
import { VirtualAccountCard } from './money/VirtualAccountCard';
import { WalletCard } from './money/WalletCard';
import { errorMessage } from '../useCustomer';

function CashAccounts({ userId }: { userId: string }) {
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
    <SectionCard title="Cash accounts" description="Investment cash accounts held for this customer at Symplus.">
      {q.isError ? (
        <ErrorState compact title="Could not load cash accounts" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">{q.isLoading ? 'Loading…' : 'No cash accounts yet.'}</p>
      ) : (
        <RecordsTable rows={shown} />
      )}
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
