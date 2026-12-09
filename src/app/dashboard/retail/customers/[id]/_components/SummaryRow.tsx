'use client';

import React from 'react';
import { BadgeCheck, Landmark, PiggyBank, Wallet } from 'lucide-react';
import { StatCard } from '@/components/ui/StatCard';
import { formatNaira } from '@/lib/labels';
import { errorMessage, type useCustomer } from './useCustomer';

type Customer = ReturnType<typeof useCustomer>;

/** Four independent cards: each loads and fails on its own. */
export function SummaryRow({ c }: { c: Customer }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Net worth"
        icon={<Landmark size={16} />}
        value={formatNaira(c.networth)}
        hint="From Symplus"
        loading={c.networthQ.isLoading}
        error={c.networthQ.isError || (!c.networthQ.isLoading && c.networth === undefined)}
        errorDetail={errorMessage(c.networthQ.error)}
        onRetry={() => void c.networthQ.refetch()}
      />
      <StatCard
        label="Wallet balance"
        icon={<Wallet size={16} />}
        value={formatNaira(c.walletBalance)}
        hint={c.summary?.wallet?.walletNumber ? `Wallet ${c.summary.wallet.walletNumber}` : 'In-app wallet'}
        loading={c.summaryQ.isLoading}
        error={!c.summaryQ.isLoading && c.walletBalance === undefined}
        onRetry={() => void c.summaryQ.refetch()}
      />
      <StatCard
        label="Total invested"
        icon={<PiggyBank size={16} />}
        value={formatNaira(c.invested)}
        hint="Mutual funds, fixed returns and bonds"
        loading={c.groupsQ.isLoading}
        error={c.groupsQ.isError || (!c.groupsQ.isLoading && c.invested === undefined)}
        errorDetail={errorMessage(c.groupsQ.error)}
        onRetry={() => void c.groupsQ.refetch()}
      />
      <StatCard
        label="Open items"
        icon={<BadgeCheck size={16} />}
        value={c.openItems === 0 ? 'None' : String(c.openItems)}
        hint={c.openItems === 0 ? 'Nothing needs attention' : 'See the notices above'}
        loading={c.summaryQ.isLoading}
      />
    </div>
  );
}
