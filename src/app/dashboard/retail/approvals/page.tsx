'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { Drawer, Table, message } from 'antd';
import type { TableColumnsType } from 'antd';
import { Search, Banknote, Flag, Hourglass, ListChecks } from 'lucide-react';

import {
  useApproveLedgerTransactionMutation,
  useGetAwaitingApprovalQuery,
  useGetLedgerSummaryQuery,
  useGetLedgerTransactionQuery,
  useRejectLedgerTransactionMutation,
  type AwaitingApprovalItem,
} from '@/auth/services/retailApi';
import { ReasonDialog } from '@/components/kyc/ReasonDialog';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { FilterBar } from '@/components/ui/FilterBar';
import { SummaryCards } from '@/components/ui/SummaryCards';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatMoney, waitedFor } from '@/components/dashboard/overview/summary';
import { errorMessage } from '@/lib/apiError';
import { formatDate, formatDateTime, tidyName, transactionCategoryLabel, transactionTypeLabel } from '@/lib/labels';
import { useUrlList } from '@/lib/useUrlState';
import { approvalsQuery, shortReference, totalsByCurrency } from './_components/approvals';

const PAGE_SIZES = [10, 25, 50];
const CATEGORIES = ['MutualFund', 'FixedDeposit'];
const input =
  'rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

type Action = { kind: 'approve' | 'reject'; item: AwaitingApprovalItem };

function ApprovalsView() {
  const list = useUrlList({ sizes: PAGE_SIZES, filterKeys: ['category', 'review'] });
  const { category, review } = list.filters;
  const [selected, setSelected] = useState<AwaitingApprovalItem | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [toast, holder] = message.useMessage();

  const q = useGetAwaitingApprovalQuery(
    approvalsQuery({ page: list.page, pageSize: list.size, q: list.q, category, review }),
  );
  const detailQ = useGetLedgerTransactionQuery(selected?.id ?? '', { skip: !selected });
  const overview = useGetAwaitingApprovalQuery('Page=1&PageSize=1');
  const ledger = useGetLedgerSummaryQuery();
  const [approve, { isLoading: approving }] = useApproveLedgerTransactionMutation();
  const [reject, { isLoading: rejecting }] = useRejectLedgerTransactionMutation();

  const data = q.data?.data;
  const rows = data?.items ?? [];
  const total = data?.totalCount ?? rows.length;
  const detail = detailQ.data?.data;

  const decide = async (kind: 'approve' | 'reject', item: AwaitingApprovalItem, remarks?: string) => {
    try {
      if (kind === 'approve') await approve({ id: item.id, remarks }).unwrap();
      else await reject({ id: item.id, remarks }).unwrap();
      toast.success(kind === 'approve' ? 'Approved. The customer has been notified.' : 'Rejected. The amount was refunded to the customer.');
      setAction(null);
      setSelected(null);
    } catch (e) {
      toast.error(errorMessage(e) || `Could not ${kind} this transaction.`);
    }
  };

  const columns: TableColumnsType<AwaitingApprovalItem> = [
    {
      title: 'Transaction',
      key: 't',
      render: (_, t) => {
        const type = transactionTypeLabel(t.transactionType);
        return (
          <div className="min-w-0">
            <div className="font-medium text-gray-900 dark:text-white">{tidyName(t.customer?.name ?? '') || type.label}</div>
            <div className="text-xs text-gray-500">
              {[t.customer?.name ? type.label : null, transactionCategoryLabel(t.category)].filter(Boolean).join(' · ')}
            </div>
            {(t.needsReview || t.autoSettles) && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {t.needsReview && <StatusChip label="Flagged for review" tone="warning" />}
                {t.autoSettles && <StatusChip label="Settles automatically" tone="info" />}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Amount',
      key: 'a',
      align: 'right',
      render: (_, t) => <span className="whitespace-nowrap font-semibold">{formatMoney(t.amount, t.currency)}</span>,
    },
    {
      title: 'Waiting',
      key: 'w',
      render: (_, t) => (
        <div>
          <div className="text-gray-700">{waitedFor(t.pendingForHours)}</div>
          <div className="text-xs text-gray-500">since {formatDate(t.transactionDate)}</div>
        </div>
      ),
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'x',
      align: 'right',
      render: (_, t) => (
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setAction({ kind: 'reject', item: t }); }}
            className="btn-quiet btn-quiet--danger btn-ink--sm"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setAction({ kind: 'approve', item: t }); }}
            className="btn-ink btn-ink--sm"
          >
            Approve
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full pb-12">
      {holder}
      <PageHeader
        title="Approvals"
        description="Investment purchases waiting for a staff decision, oldest first."
      />

      <SummaryCards
        loading={overview.isLoading || ledger.isLoading}
        error={overview.isError || ledger.isError}
        onRetry={() => {
          void overview.refetch();
          void ledger.refetch();
        }}
        items={[
          { label: 'Waiting for a decision', value: overview.data?.data?.totalCount ?? 0, hint: 'Investment purchases on hold', icon: <ListChecks size={18} /> },
          {
            label: 'Money on hold',
            value: totalsByCurrency((overview.data?.data?.totals ?? []).map((t) => ({ amount: t.total, currency: t.currency })))
              .map((t) => formatMoney(t.total, t.currency))
              .join(' + ') || 'None',
            hint: 'Total of everything waiting',
            icon: <Banknote size={18} />,
            tint: 'bg-emerald-100 text-emerald-700',
          },
          { label: 'Flagged for review', value: ledger.data?.data?.needsReviewCount ?? 0, hint: 'Look at these carefully', icon: <Flag size={18} />, tint: 'bg-amber-100 text-amber-700' },
          { label: 'Longest wait', value: waitedFor(overview.data?.data?.items?.[0]?.pendingForHours), hint: 'The oldest purchase in the queue', icon: <Hourglass size={18} />, tint: 'bg-red-100 text-red-700' },
        ]}
      />

      <FilterBar>
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search approvals"
            value={list.searchDraft}
            onChange={(e) => list.setSearchDraft(e.target.value)}
            placeholder="Search reference or customer"
            className={`${input} w-full pl-9`}
          />
        </div>
        <select aria-label="Type" value={category ?? ''} onChange={(e) => list.set({ category: e.target.value, page: null })} className={input}>
          <option value="">All types</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{transactionCategoryLabel(c)}</option>)}
        </select>
        <select aria-label="Flags" value={review ?? ''} onChange={(e) => list.set({ review: e.target.value, page: null })} className={input}>
          <option value="">All</option>
          <option value="flagged">Flagged for review</option>
        </select>
        {list.hasFilters && (
          <button type="button" onClick={list.clear} className="btn-ink btn-ink--sm">Clear filters</button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState title="Could not load approvals" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <div className="contents">
          <Table<AwaitingApprovalItem>
            rowKey="id"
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
              showTotal: (n) => `${n.toLocaleString()} waiting`,
              onChange: (p, s) => list.set({ page: p, size: s === PAGE_SIZES[0] ? null : s }),
            }}
            locale={{
              emptyText:
                q.isLoading || q.isFetching ? (
                  <div className="py-16" />
                ) : (
                  <EmptyState
                    title={list.hasFilters ? 'Nothing matches these filters' : 'Nothing is waiting for approval'}
                    description={list.hasFilters ? 'Clear the filters to see everything that is waiting.' : 'New investment purchases will appear here.'}
                  />
                ),
            }}
          />
        </div>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} size={520} title="Transaction details" destroyOnHidden>
        {selected && (
          <div className="space-y-5">
            <FieldGrid columns={2}>
              <Field label="Type" value={transactionTypeLabel(selected.transactionType).label} />
              <Field label="Amount" value={formatMoney(selected.amount, selected.currency)} />
              <Field label="Customer" value={selected.customer?.name || detail?.customer?.name || (detail ? "Name not on record" : undefined)} unavailable={detailQ.isError} />
              <Field label="Waiting" value={`${waitedFor(selected.pendingForHours)} (since ${formatDateTime(selected.transactionDate)})`} />
              <Field label="Reference" value={shortReference(selected.reference)} mono />
              <Field label="Fund account" value={detail?.transaction.fundAccountId || undefined} mono />
              <Field label="Description" value={selected.description || undefined} />
              <Field label="Pay from" value={detail?.transaction.debitAccountName || detail?.transaction.debitAccount || undefined} />
            </FieldGrid>
            {detailQ.isError && <ErrorState compact title="Could not load the full record" message={errorMessage(detailQ.error)} />}
            {detail?.transaction.userId && (
              <Link href={`/dashboard/retail/customers/${detail.transaction.userId}?section=money`} className="inline-block text-sm font-medium text-[#961A1C] hover:underline">
                Open customer
              </Link>
            )}
            <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
              <button type="button" onClick={() => setAction({ kind: 'reject', item: selected })} className="btn-quiet btn-quiet--danger">
                Reject
              </button>
              <button type="button" onClick={() => setAction({ kind: 'approve', item: selected })} className="btn-ink">
                Approve
              </button>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={action?.kind === 'approve'}
        title="Approve this purchase?"
        message={
          action
            ? `${formatMoney(action.item.amount, action.item.currency)} will be marked as successful and the customer will be told. No money moves.`
            : ''
        }
        confirmText="Approve"
        loading={approving}
        onCancel={() => setAction(null)}
        onConfirm={async () => {
          if (action) await decide('approve', action.item);
        }}
      />
      <ReasonDialog
        open={action?.kind === 'reject'}
        title="Reject this purchase?"
        message={
          action
            ? `It will be marked as failed and ${formatMoney(action.item.amount, action.item.currency)} will be refunded to the customer's wallet. Give a reason for the record.`
            : ''
        }
        confirmText="Reject and refund"
        loading={rejecting}
        onCancel={() => setAction(null)}
        onSubmit={async (reason) => {
          if (action) await decide('reject', action.item, reason);
        }}
      />
    </div>
  );
}

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
      <ApprovalsView />
    </Suspense>
  );
}
