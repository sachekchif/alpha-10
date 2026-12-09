'use client';

import React, { useState } from 'react';
import { Table } from 'antd';
import type { TableColumnsType } from 'antd';

import { useGetLedgerTransactionsQuery, type LedgerTransaction } from '@/auth/services/retailApi';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDateTime, formatNaira, transactionCategoryLabel, transactionStatusLabel, transactionTypeLabel } from '@/lib/labels';
import { errorMessage } from '../../useCustomer';

const CATEGORIES = ['Wallet', 'FixedDeposit', 'CashDeposit', 'MutualFund'];
const STATUSES = ['Successful', 'Pending', 'Failed'];
/** Real `transactionType` values: the API filters on these exactly. */
const TYPES = ['CashInflow', 'WalletDebit', 'WalletTransfer', 'FixedDepositPlacement', 'MutualFundSubscription', 'MutualFundTopUpSubscription'];

const sel =
  'rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

export function TransactionsTable({ userId }: { userId: string }) {
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const q = useGetLedgerTransactionsQuery({ id: userId, category, type, status, from, to, page, pageSize });
  const data = q.data?.data as { transactions?: LedgerTransaction[]; totalCount?: number } | undefined;
  const rows = data?.transactions ?? [];
  const filtered = !!(category || type || status || from || to);

  const reset = () => {
    setCategory('');
    setType('');
    setStatus('');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const change = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    set(e.target.value);
    setPage(1);
  };

  const columns: TableColumnsType<LedgerTransaction> = [
    {
      title: 'Transaction',
      key: 'what',
      render: (_, t) => {
        const ty = transactionTypeLabel(t.transactionType ?? t.type);
        return (
          <div className="min-w-0">
            <div className="font-medium text-gray-900 dark:text-white">{ty.label}</div>
            <div className="max-w-[320px] truncate text-xs text-gray-500" title={t.description}>
              {transactionCategoryLabel(t.category)}
              {t.description ? ` · ${t.description}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Amount',
      key: 'amount',
      align: 'right',
      render: (_, t) => {
        const d = transactionTypeLabel(t.transactionType ?? t.type).direction;
        const tone = d === 'in' ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-900 dark:text-white';
        return (
          <span className={`whitespace-nowrap font-medium ${tone}`}>
            {d === 'in' ? '+' : d === 'out' ? '−' : ''}
            {formatNaira(t.amount)}
          </span>
        );
      },
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, t) => {
        const s = transactionStatusLabel(t.status);
        return <StatusChip label={s.label} tone={s.tone} />;
      },
    },
    { title: 'Date', key: 'date', render: (_, t) => <span className="whitespace-nowrap text-gray-600">{formatDateTime(t.transactionDate ?? t.createdDate ?? t.timestamp)}</span> },
    { title: 'Reference', key: 'ref', responsive: ['lg'], render: (_, t) => <span className="font-mono text-xs text-gray-500">{t.reference}</span> },
  ];

  return (
    <SectionCard
      title="Transactions"
      actions={
        filtered && (
          <button type="button" onClick={reset} className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">
            Clear filters
          </button>
        )
      }
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-500">
          Product
          <select value={category} onChange={change(setCategory)} className={`${sel} mt-1 block`}>
            <option value="">All products</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{transactionCategoryLabel(c)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-500">
          Type
          <select value={type} onChange={change(setType)} className={`${sel} mt-1 block`}>
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>{transactionTypeLabel(t).label}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-500">
          Status
          <select value={status} onChange={change(setStatus)} className={`${sel} mt-1 block`}>
            <option value="">Any status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-500">
          From
          <input type="date" value={from} max={to || undefined} onChange={change(setFrom)} className={`${sel} mt-1 block`} />
        </label>
        <label className="text-xs text-gray-500">
          To
          <input type="date" value={to} min={from || undefined} onChange={change(setTo)} className={`${sel} mt-1 block`} />
        </label>
      </div>

      {q.isError ? (
        <ErrorState compact title="Could not load transactions" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <Table<LedgerTransaction>
          size="middle"
          rowKey={(t) => t.id ?? t.reference ?? ''}
          columns={columns}
          dataSource={rows}
          loading={q.isFetching}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize,
            total: data?.totalCount ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 25, 50],
            showTotal: (total) => `${total.toLocaleString('en-NG')} transactions`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
          locale={{
            emptyText: q.isFetching ? ' ' : (
              <EmptyState
                title={filtered ? 'No transactions match these filters' : 'No transactions yet'}
                description={filtered ? 'Try a wider date range or clear the filters.' : 'Nothing has been recorded for this customer.'}
              />
            ),
          }}
        />
      )}
    </SectionCard>
  );
}
