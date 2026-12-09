'use client';

import React, { Suspense, useState } from 'react';
import { Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { RefreshCw, Search, Clock, Hourglass, ShieldAlert } from 'lucide-react';

import { useGetPendingKycQuery, type PendingKycItem } from '@/auth/services/retailApi';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FilterBar } from '@/components/ui/FilterBar';
import { SummaryCards } from '@/components/ui/SummaryCards';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { errorMessage } from '@/lib/apiError';
import { fullName, initials, kycStatusLabel, tidyName, waitingLabel } from '@/lib/labels';
import { maskBvn } from '@/lib/mask';
import { useUrlList } from '@/lib/useUrlState';
import { KycReviewDrawer } from './_components/KycReviewDrawer';
import { filterQueue, itemUserId, pendingItems } from './_components/queue';

const PAGE_SIZES = [10, 25, 50];

function daysSince(value?: string | null): number | null {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? Math.floor((Date.now() - t) / 86_400_000) : null;
}

function QueueView() {
  const list = useUrlList({ sizes: PAGE_SIZES, filterKeys: [] });
  const [open, setOpen] = useState<PendingKycItem | null>(null);
  const q = useGetPendingKycQuery();

  const all = pendingItems(q.data?.data);
  const rows = filterQueue(all, list.q);
  const days = all.map((i) => daysSince(i.kyc?.dateCreated)).filter((d): d is number => d !== null);

  const columns: TableColumnsType<PendingKycItem> = [
    {
      title: 'Customer',
      key: 'c',
      render: (_, i) => {
        const name = tidyName(fullName(i.profile));
        return (
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#961A1C]/10 text-xs font-semibold text-[#961A1C]">{initials(name)}</span>
            <div className="min-w-0">
              <div className="font-medium text-gray-900 dark:text-white">{name}</div>
              <div className="truncate text-xs text-gray-500">{i.profile?.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Contact',
      key: 'p',
      responsive: ['md'],
      render: (_, i) => (
        <div className="whitespace-nowrap">
          <div>{i.profile?.phoneNumber ?? 'No phone'}</div>
          <div className="font-mono text-xs text-gray-500">BVN {maskBvn(i.profile?.bvn)}</div>
        </div>
      ),
    },
    {
      title: 'Status',
      key: 's',
      render: (_, i) => {
        const s = kycStatusLabel(i.kyc?.status);
        return <StatusChip label={s.label} tone={s.tone} />;
      },
    },
    { title: 'Waiting', key: 'w', render: (_, i) => <span className="whitespace-nowrap">{waitingLabel(i.kyc?.dateCreated)}</span> },
    {
      title: <span className="sr-only">Review</span>,
      key: 'r',
      align: 'right',
      render: () => <span className="btn-ink btn-ink--sm">Review</span>,
    },
  ];

  return (
    <div className="w-full pb-12">
      <PageHeader
        title="KYC review"
        description="Customers who have submitted their details and are waiting for a decision."
        actions={
          <button
            type="button"
            onClick={() => void q.refetch()}
            disabled={q.isFetching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <RefreshCw size={14} className={q.isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />
      <SummaryCards
        loading={q.isLoading}
        error={q.isError}
        onRetry={() => void q.refetch()}
        items={[
          { label: 'Waiting for review', value: all.length, hint: 'Customers who cannot proceed yet', icon: <ShieldAlert size={18} /> },
          { label: 'Longest wait', value: days.length ? waitingLabel(all.map((i) => i.kyc?.dateCreated).filter(Boolean).sort()[0]) : 'None', hint: 'Oldest submission in the queue', icon: <Hourglass size={18} />, tint: 'bg-amber-100 text-amber-700' },
          { label: 'Over a week old', value: days.filter((d) => d > 7).length, hint: 'Worth clearing first', icon: <Clock size={18} />, tint: 'bg-red-100 text-red-700' },
        ]}
      />

      <FilterBar>
        <div className="relative min-w-[240px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search the review queue"
            value={list.searchDraft}
            onChange={(e) => list.setSearchDraft(e.target.value)}
            placeholder="Search name, email, phone or BVN"
            className="w-full rounded-md border border-gray-300 bg-white py-1.5 pl-9 pr-3 text-sm dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
      </FilterBar>

      {q.isError ? (
        <ErrorState title="Could not load the review queue" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <Table<PendingKycItem>
          rowKey={(i) => itemUserId(i)}
          columns={columns}
          dataSource={rows}
          loading={q.isLoading || q.isFetching}
          onRow={(i) => ({ onClick: () => setOpen(i), className: 'cursor-pointer' })}
          pagination={{
            current: list.page,
            pageSize: list.size,
            total: rows.length,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZES,
            onChange: (p, s) => list.set({ page: p, size: s === PAGE_SIZES[0] ? null : s }),
          }}
          locale={{
            emptyText:
              q.isLoading || q.isFetching ? (
                <div className="py-16" />
              ) : list.q ? (
                <EmptyState title="No one in the queue matches that search" description="Check the spelling or clear the search." action={<button type="button" onClick={list.clear} className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">Clear search</button>} />
              ) : (
                <EmptyState title="Nothing waiting for review" description="New KYC submissions will show up here." />
              ),
          }}
        />
      )}
      <KycReviewDrawer item={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export default function KycPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
      <QueueView />
    </Suspense>
  );
}
