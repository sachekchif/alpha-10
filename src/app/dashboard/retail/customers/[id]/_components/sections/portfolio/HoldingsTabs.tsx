'use client';

import React from 'react';
import { Table } from 'antd';
import type { TableColumnsType } from 'antd';

import {
  useGetMutualFundHoldingsQuery,
  useGetUserBondsQuery,
  useGetUserFixedReturnsQuery,
  useGetUserStocksQuery,
} from '@/auth/services/retailApi';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDate, formatDateTime, formatNaira, yesNo } from '@/lib/labels';
import { errorMessage } from '../../useCustomer';
import { HOLDING_TABS, type HoldingTab } from './GroupCards';
import { gainLossPercent, isYes, maturityLabel, splitSymplusHoldings, sumBy, type FixedReturnRow, type FundHolding } from './portfolioData';
import { RecordsTable } from './RecordsTable';

function GainLoss({ amount, cost }: { amount?: number; cost?: number }) {
  if (amount === undefined || amount === null) return <span className="text-gray-400">Not available</span>;
  const pct = gainLossPercent(cost, amount);
  const tone = amount > 0 ? 'text-emerald-700 dark:text-emerald-400' : amount < 0 ? 'text-red-700 dark:text-red-400' : 'text-gray-600';
  return (
    <span className={`whitespace-nowrap font-medium ${tone}`}>
      {amount > 0 ? '+' : ''}
      {formatNaira(amount)}
      {pct !== undefined && <span className="ml-1 text-xs">({pct.toFixed(2)}%)</span>}
    </span>
  );
}

function MutualFunds({ userId, onOpenFund }: { userId: string; onOpenFund: (f: FundHolding) => void }) {
  const q = useGetMutualFundHoldingsQuery(userId);
  const { rows, error: symplusError } = splitSymplusHoldings<FundHolding>(q.data?.data);

  if (q.isError) return <ErrorState compact title="Could not load mutual funds" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (symplusError) return <ErrorState compact title="Symplus did not return fund holdings" message={symplusError} onRetry={() => void q.refetch()} />;

  const columns: TableColumnsType<FundHolding> = [
    {
      title: 'Fund',
      key: 'fund',
      render: (_, f) => (
        <div className="min-w-0">
          <div className="font-medium text-gray-900 dark:text-white">{f.fund_description || 'Unnamed fund'}</div>
          <div className="text-xs text-gray-500">{f.account_description}{isYes(f.is_money_market_fund_yesno) ? ' · Money market' : ''}</div>
        </div>
      ),
    },
    { title: 'Units', key: 'units', align: 'right', render: (_, f) => f.balance_quantity?.toLocaleString('en-NG') ?? '—' },
    { title: 'Value', key: 'value', align: 'right', render: (_, f) => formatNaira(f.current_value) },
    { title: 'Cost', key: 'cost', align: 'right', responsive: ['lg'], render: (_, f) => formatNaira(f.cost_value) },
    { title: 'Gain or loss', key: 'gain', align: 'right', render: (_, f) => <GainLoss amount={f.gain_loss_amount} cost={f.cost_value} /> },
    {
      title: <span className="sr-only">Details</span>,
      key: 'open',
      align: 'right',
      render: (_, f) => (
        <button type="button" onClick={() => onOpenFund(f)} className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">
          Details
        </button>
      ),
    },
  ];

  return (
    <Table<FundHolding>
      size="middle"
      rowKey={(f) => f.fund_account_id ?? f.account_description ?? ''}
      columns={columns}
      dataSource={rows}
      loading={q.isLoading}
      pagination={false}
      scroll={{ x: 'max-content' }}
      locale={{ emptyText: <EmptyState title="No mutual fund holdings" description="This customer has not invested in a mutual fund." /> }}
    />
  );
}

function FixedReturns({ userId }: { userId: string }) {
  const q = useGetUserFixedReturnsQuery(userId);
  const rows = (Array.isArray(q.data?.data) ? q.data?.data : []) as unknown as FixedReturnRow[];

  if (q.isError) return <ErrorState compact title="Could not load fixed returns" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;

  const open = rows.filter((r) => !isYes(r.is_closed_yesno));
  const columns: TableColumnsType<FixedReturnRow> = [
    {
      title: 'Placement',
      key: 'p',
      render: (_, r) => (
        <div className="min-w-0">
          <div className="font-medium text-gray-900 dark:text-white">{r.product_description || 'Fixed return'}</div>
          <div className="font-mono text-xs text-gray-500">{r.placement_id}</div>
        </div>
      ),
    },
    { title: 'Invested', key: 'inv', align: 'right', render: (_, r) => formatNaira(r.investment_amount) },
    { title: 'Current balance', key: 'bal', align: 'right', render: (_, r) => formatNaira(r.current_balance_amount) },
    { title: 'Interest so far', key: 'int', align: 'right', responsive: ['lg'], render: (_, r) => formatNaira(r.accrued_interest_amount) },
    { title: 'Tenor', key: 'tenor', responsive: ['md'], render: (_, r) => (r.tenor_days ? `${r.tenor_days} days` : '—') },
    {
      title: 'Maturity',
      key: 'mat',
      render: (_, r) => (
        <div className="whitespace-nowrap">
          <div>{formatDate(r.maturity_date)}</div>
          <div className="text-xs text-gray-500">{isYes(r.is_closed_yesno) ? 'Closed' : maturityLabel(r.maturity_date)}</div>
        </div>
      ),
    },
  ];

  return (
    <>
      {rows.length > 0 && (
        <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
          {open.length} open of {rows.length} placements · current balance on open ones{' '}
          <strong>{formatNaira(sumBy(open, (r) => r.current_balance_amount))}</strong>
        </p>
      )}
      <Table<FixedReturnRow>
        size="middle"
        rowKey={(r) => r.placement_id ?? ''}
        columns={columns}
        dataSource={rows}
        loading={q.isLoading}
        pagination={rows.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: <EmptyState title="No fixed returns" description="This customer has no fixed return placements." /> }}
      />
    </>
  );
}

function Bonds({ userId }: { userId: string }) {
  const q = useGetUserBondsQuery(userId);
  const { rows, error } = splitSymplusHoldings<Record<string, unknown>>(q.data?.data);
  if (q.isError) return <ErrorState compact title="Could not load bonds" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (error) return <ErrorState compact title="Symplus did not return bond holdings" message={error} onRetry={() => void q.refetch()} />;
  if (q.isLoading) return <p className="py-6 text-center text-sm text-gray-500">Loading…</p>;
  return rows.length === 0 ? <EmptyState title="No bond holdings" description="This customer does not hold any bonds." /> : <RecordsTable rows={rows} />;
}

function Stocks({ userId }: { userId: string }) {
  const q = useGetUserStocksQuery(userId);
  if (q.isError) return <ErrorState compact title="Could not load the stocks account" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.isLoading) return <p className="py-6 text-center text-sm text-gray-500">Loading…</p>;
  const acct = (q.data?.data as { stockAccount?: Record<string, unknown> | null } | undefined)?.stockAccount;
  if (!acct) return <EmptyState title="No stocks account" description="This customer has not opened a stocks account." />;
  return (
    <FieldGrid columns={3}>
      <Field label="CSCS number" value={acct.cscsNumber as string} mono />
      <Field label="CHN" value={acct.chnNumber as string} mono />
      <Field label="Broker" value={acct.brokerCode as string} />
      <Field label="Agreement accepted" value={<StatusChip label={yesNo(acct.agreementAccepted as boolean)} tone={acct.agreementAccepted ? 'success' : 'warning'} />} />
      <Field label="Accepted on" value={acct.agreementAcceptedAt ? formatDateTime(acct.agreementAcceptedAt as string) : undefined} />
      <Field label="Opened" value={formatDateTime(acct.createdAt as string)} />
    </FieldGrid>
  );
}

export function HoldingsTabs({
  userId,
  active,
  onChange,
  onOpenFund,
}: {
  userId: string;
  active: HoldingTab;
  onChange: (t: HoldingTab) => void;
  onOpenFund: (f: FundHolding) => void;
}) {
  return (
    <SectionCard title="Holdings">
      <div role="tablist" aria-label="Product" className="-mt-1 mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-gray-200 dark:border-gray-800">
        {HOLDING_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === active}
            onClick={() => onChange(t.id)}
            className={`-mb-px cursor-pointer whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
              t.id === active ? 'border-[#961A1C] text-[#961A1C]' : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Only the visible product is fetched. */}
      {active === 'mutual_funds' && <MutualFunds userId={userId} onOpenFund={onOpenFund} />}
      {active === 'fixed_returns' && <FixedReturns userId={userId} />}
      {active === 'bonds' && <Bonds userId={userId} />}
      {active === 'stocks' && <Stocks userId={userId} />}
    </SectionCard>
  );
}
