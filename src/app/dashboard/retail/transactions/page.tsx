'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { Drawer, Table, message } from 'antd';
import type { TableColumnsType } from 'antd';
import { RefreshCw, Search, ArrowLeftRight, CheckCircle2, Clock, XCircle } from 'lucide-react';

import {
  useGetTransferByIdQuery,
  useGetTransfersQuery,
  useQueryTransferStatusMutation,
  type Transfer,
} from '@/auth/services/retailApi';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { FilterBar } from '@/components/ui/FilterBar';
import { SummaryCards } from '@/components/ui/SummaryCards';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { errorMessage } from '@/lib/apiError';
import { formatDateTime, formatNaira, tidyName, transactionStatusLabel } from '@/lib/labels';
import { useUrlList } from '@/lib/useUrlState';
import { senderName, toApiDate, transferReference, transferRows } from './_components/transfers';

const PAGE_SIZES = [10, 25, 50];
const STATUSES = ['Successful', 'Pending', 'Failed'];
const input =
  'rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

function TransfersView() {
  const list = useUrlList({ sizes: PAGE_SIZES, filterKeys: ['status', 'from', 'to'] });
  const { status, from, to } = list.filters;
  const [selected, setSelected] = useState<Transfer | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [toast, holder] = message.useMessage();

  const q = useGetTransfersQuery({
    page: list.page,
    pageSize: list.size,
    search: list.q || undefined,
    status,
    from: toApiDate(from ?? ''),
    to: toApiDate(to ?? '', true),
  });
  const all = useGetTransfersQuery({ page: 1, pageSize: 1 });
  const ok = useGetTransfersQuery({ page: 1, pageSize: 1, status: 'Successful' });
  const waiting = useGetTransfersQuery({ page: 1, pageSize: 1, status: 'Pending' });
  const failed = useGetTransfersQuery({ page: 1, pageSize: 1, status: 'Failed' });
  const stats = [all, ok, waiting, failed];
  const detailQ = useGetTransferByIdQuery(selected?.id ?? '', { skip: !selected?.id });
  const [requery] = useQueryTransferStatusMutation();

  const data = q.data?.data;
  const rows = transferRows(data);
  const total = data?.totalCount ?? rows.length;
  const detail = detailQ.data?.data ?? selected;

  const checkStatus = async (t: Transfer) => {
    if (!t.id) return;
    setChecking(t.id);
    try {
      await requery(t.id).unwrap();
      toast.success('Status refreshed from the bank.');
    } catch (e) {
      toast.error(errorMessage(e) || 'Could not check the status.');
    } finally {
      setChecking(null);
    }
  };

  const columns: TableColumnsType<Transfer> = [
    {
      title: 'Transfer',
      key: 't',
      render: (_, t) => (
        <div className="min-w-0">
          <div className="font-medium text-gray-900 dark:text-white">{tidyName(senderName(t))}</div>
          <div className="font-mono text-xs text-gray-500">{transferReference(t)}</div>
        </div>
      ),
    },
    {
      title: 'To',
      key: 'to',
      render: (_, t) => (
        <div>
          <div className="text-gray-900 dark:text-gray-100">{t.destinationAccountName || t.beneficiaryAccountName || 'Unnamed account'}</div>
          <div className="font-mono text-xs text-gray-500">{t.destinationAccount || t.beneficiaryAccountNumber}</div>
        </div>
      ),
    },
    { title: 'Amount', key: 'a', align: 'right', render: (_, t) => <span className="whitespace-nowrap font-medium">{formatNaira(t.transferAmount ?? t.amount)}</span> },
    {
      title: 'Status',
      key: 's',
      render: (_, t) => {
        const s = transactionStatusLabel(t.status);
        return (
          <div>
            <StatusChip label={s.label} tone={s.tone} />
            {t.responseMessage && s.tone !== 'success' && (
              <div className="mt-0.5 max-w-[220px] truncate text-xs text-gray-500" title={t.responseMessage}>{t.responseMessage}</div>
            )}
          </div>
        );
      },
    },
    { title: 'Date', key: 'd', render: (_, t) => <span className="whitespace-nowrap text-gray-600">{formatDateTime(t.createdAt)}</span> },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'x',
      align: 'right',
      render: (_, t) => (
        <button
          type="button"
          disabled={checking === t.id}
          onClick={(e) => {
            e.stopPropagation();
            void checkStatus(t);
          }}
          className="btn-quiet btn-ink--sm"
        >
          <RefreshCw size={13} className={checking === t.id ? 'animate-spin' : ''} />
          {checking === t.id ? 'Checking…' : 'Check status'}
        </button>
      ),
    },
  ];

  return (
    <div className="w-full pb-12">
      {holder}
      <PageHeader title="Bank transfers" description="Money customers have sent out to other banks. Open one for the bank's response." />
      <SummaryCards
        loading={stats.some((x) => x.isLoading)}
        error={stats.some((x) => x.isError)}
        onRetry={() => stats.forEach((x) => void x.refetch())}
        items={[
          { label: 'All transfers', value: all.data?.data?.totalCount ?? 0, hint: 'Money sent to other banks', icon: <ArrowLeftRight size={18} /> },
          { label: 'Successful', value: ok.data?.data?.totalCount ?? 0, hint: 'Confirmed by the bank', icon: <CheckCircle2 size={18} />, tint: 'bg-emerald-100 text-emerald-700' },
          { label: 'Pending', value: waiting.data?.data?.totalCount ?? 0, hint: 'Check these with the bank', icon: <Clock size={18} />, tint: 'bg-amber-100 text-amber-700' },
          { label: 'Failed', value: failed.data?.data?.totalCount ?? 0, hint: 'Did not go through', icon: <XCircle size={18} />, tint: 'bg-red-100 text-red-700' },
        ]}
      />

      <FilterBar>
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search transfers"
            value={list.searchDraft}
            onChange={(e) => list.setSearchDraft(e.target.value)}
            placeholder="Search reference, name or account"
            className={`${input} w-full pl-9`}
          />
        </div>
        <select aria-label="Status" value={status ?? ''} onChange={(e) => list.set({ status: e.target.value, page: null })} className={input}>
          <option value="">Any status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-xs text-gray-500">
          From
          <input type="date" value={from ?? ''} max={to || undefined} onChange={(e) => list.set({ from: e.target.value, page: null })} className={input} />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-gray-500">
          To
          <input type="date" value={to ?? ''} min={from || undefined} onChange={(e) => list.set({ to: e.target.value, page: null })} className={input} />
        </label>
        {list.hasFilters && (
          <button type="button" onClick={list.clear} className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">Clear filters</button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState title="Could not load transfers" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <Table<Transfer>
          rowKey={(t) => t.id ?? transferReference(t) ?? ''}
          columns={columns}
          dataSource={rows}
          loading={q.isLoading || q.isFetching}
          scroll={{ x: 'max-content' }}
          onRow={(t) => ({ onClick: () => setSelected(t), className: 'cursor-pointer' })}
          pagination={{
            current: list.page,
            pageSize: list.size,
            total,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZES,
            showTotal: (n) => `${n.toLocaleString('en-NG')} transfers`,
            onChange: (p, s) => list.set({ page: p, size: s === PAGE_SIZES[0] ? null : s }),
          }}
          locale={{
            emptyText:
              q.isLoading || q.isFetching ? (
                <div className="py-16" />
              ) : (
                <EmptyState
                  title={list.hasFilters ? 'No transfers match these filters' : 'No transfers yet'}
                  description={list.hasFilters ? 'Try a wider date range or clear the filters.' : 'Transfers will appear here once customers send money.'}
                />
              ),
          }}
        />
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} size={520} title="Transfer details" destroyOnHidden>
        {detailQ.isError && <ErrorState compact title="Could not load the full record" message={errorMessage(detailQ.error)} />}
        {detail && (
          <div className="space-y-4">
            <FieldGrid columns={2}>
              <Field label="Reference" value={transferReference(detail)} mono />
              <Field label="Amount" value={formatNaira(detail.transferAmount ?? detail.amount)} />
              <Field label="Status" value={(() => { const s = transactionStatusLabel(detail.status); return <StatusChip label={s.label} tone={s.tone} />; })()} />
              <Field label="Date" value={formatDateTime(detail.createdAt)} />
              <Field label="Sender" value={senderName(detail)} />
              <Field label="From account" value={detail.sourceAccount} mono />
              <Field label="To" value={detail.destinationAccountName || detail.beneficiaryAccountName} />
              <Field label="To account" value={detail.destinationAccount || detail.beneficiaryAccountNumber} mono />
              <Field label="Bank" value={detail.beneficiaryBankName || detail.destinationBankCode || detail.beneficiaryBankCode} />
              <Field label="Narration" value={detail.narration} />
              <Field label="Bank response" value={[detail.responseCode && `Code ${detail.responseCode}`, detail.responseMessage].filter(Boolean).join(': ') || undefined} />
              <Field label="Session ID" value={detail.sessionId} mono />
              <Field label="Last updated" value={formatDateTime(detail.updatedAt)} />
            </FieldGrid>
            {(detail.userId || detail.customer?.id) && (
              <Link href={`/dashboard/retail/customers/${detail.userId || detail.customer?.id}?section=money`} className="inline-block text-sm font-medium text-[#961A1C] hover:underline">
                Open customer
              </Link>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default function TransfersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
      <TransfersView />
    </Suspense>
  );
}
