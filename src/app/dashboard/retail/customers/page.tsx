'use client';

import React, { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUrlList } from '@/lib/useUrlState';
import { Select, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { Download, Fingerprint, RefreshCw, Search, Users, X } from 'lucide-react';

import { useGetRetailUsersQuery, type RetailUser } from '@/auth/services/retailApi';
import { maskBvn } from '@/lib/mask';
import { avatarSlot, formatDate, fullName, initials, kycStatusLabel, tidyName, userStatusLabel } from '@/lib/labels';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterBar } from '@/components/ui/FilterBar';
import { StatusChip } from '@/components/ui/StatusChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { CustomerActions } from './_components/CustomerActions';
import { CustomerStats } from './_components/CustomerStats';

const STATUS_OPTIONS = [
  { value: 'All', label: 'All statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Suspended', label: 'Suspended' },
  { value: 'Deleted', label: 'Deleted' },
];

// Values are what the API accepts for `kycStatus`; labels are what staff read.
const KYC_OPTIONS = [
  { value: 'All', label: 'All KYC states' },
  { value: 'Pending', label: kycStatusLabel('Pending').label },
  { value: 'Approved', label: kycStatusLabel('Approved').label },
  { value: 'Rejected', label: kycStatusLabel('Rejected').label },
];

const PAGE_SIZES = [10, 25, 50];

// Soft tints, one per slot, so a list of customers is easy to tell apart at a glance.
const AVATAR_TONES = [
  'bg-[#961A1C]/10 text-[#961A1C]',
  'bg-sky-100 text-sky-800',
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-800',
  'bg-violet-100 text-violet-800',
  'bg-slate-200 text-slate-700',
];

function csvCell(value: unknown) {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportPageAsCsv(rows: RetailUser[]) {
  const header = ['Name', 'Email', 'Phone', 'Status', 'Joined'];
  const lines = rows.map((c) =>
    [fullName(c), c.email, c.phoneNumber, userStatusLabel(c.status).label, formatDate(c.createdAt)].map(csvCell).join(','),
  );
  const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function CustomerCell({ customer }: { customer: RetailUser }) {
  const name = tidyName(fullName(customer));
  return (
    <div className="flex min-w-0 items-center gap-3">
      {customer.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={customer.photoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span
          aria-hidden
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${AVATAR_TONES[avatarSlot(name)]}`}
        >
          {initials(name)}
        </span>
      )}
      <div className="min-w-0">
        <Link
          href={`/dashboard/retail/customers/${customer.id}`}
          onClick={(e) => e.stopPropagation()}
          className="block truncate font-semibold !text-gray-900 hover:!text-[#961A1C] dark:!text-white"
        >
          {name}
        </Link>
        <div className="mt-0.5 truncate text-[13px] text-gray-500 dark:text-gray-400">
          {customer.email || 'No email'}
          {customer.username ? ` · @${customer.username}` : ''}
        </div>
      </div>
    </div>
  );
}

function CustomersView() {
  const router = useRouter();
  const list = useUrlList({ sizes: PAGE_SIZES, filterKeys: ['status', 'kyc'] });
  const { q, page, size, searchDraft, setSearchDraft } = list;
  const status = list.filters.status ?? 'All';
  const kyc = list.filters.kyc ?? 'All';
  const setParams = list.set;

  const { data, isLoading, isFetching, isError, error, refetch } = useGetRetailUsersQuery({
    page,
    pageSize: size,
    search: q || undefined,
    status: status === 'All' ? undefined : status,
    kycStatus: kyc === 'All' ? undefined : kyc,
  });

  const customers: RetailUser[] = useMemo(
    () => data?.data?.users || data?.data?.items || data?.data?.data || [],
    [data],
  );
  const totalCount = data?.data?.totalCount ?? customers.length;
  const hasFilters = list.hasFilters;
  const clearFilters = list.clear;

  const columns: TableColumnsType<RetailUser> = [
    {
      title: 'Customer',
      key: 'customer',
      render: (_, c) => <CustomerCell customer={c} />,
    },
    {
      title: 'Contact',
      key: 'contact',
      responsive: ['md'],
      render: (_, c) => (
        <div className="text-sm">
          <div className="whitespace-nowrap text-gray-900 dark:text-gray-100">{c.phoneNumber || 'No phone'}</div>
          <div className="whitespace-nowrap font-mono text-xs text-gray-500">{c.bvn ? `BVN ${maskBvn(c.bvn)}` : 'No BVN'}</div>
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, c) => {
        const st = userStatusLabel(c.status);
        return (
          <div className="flex flex-col items-start gap-1.5">
            <StatusChip label={st.label} tone={st.tone} />
            <div className="flex items-center gap-2 text-xs text-gray-500">
              {c.biometricLoginEnabled && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Fingerprint size={13} aria-hidden /> Biometrics
                </span>
              )}
              {!!c.loginAttempts && (
                <span className="font-medium text-amber-700">
                  {c.loginAttempts} failed {c.loginAttempts === 1 ? 'login' : 'logins'}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Joined',
      key: 'joined',
      responsive: ['md'],
      render: (_, c) => <span className="whitespace-nowrap text-sm">{formatDate(c.createdAt)}</span>,
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'actions',
      width: 56,
      align: 'right',
      render: (_, c) => <CustomerActions customer={c} onDone={() => void refetch()} />,
    },
  ];

  const errorText =
    (error as { data?: { statusMessage?: string } } | undefined)?.data?.statusMessage ||
    'The customer list could not be loaded.';

  return (
    <div className="pb-12">
      <PageHeader
        title="Customers"
        description={
          isLoading ? 'Loading…' : `${totalCount.toLocaleString()} retail ${totalCount === 1 ? 'customer' : 'customers'}`
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => exportPageAsCsv(customers)}
              disabled={customers.length === 0}
              title="Downloads the customers currently shown as a CSV file"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-gray-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              <Download size={14} /> Export this page
            </button>
          </>
        }
      />

      <CustomerStats />

      <FilterBar>
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
          <input
            type="search"
            aria-label="Search customers"
            placeholder="Search name, email, phone or BVN"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white py-1.5 pl-9 pr-8 text-sm text-gray-900 placeholder-gray-400 focus:border-[#961A1C] focus:outline-none focus:ring-1 focus:ring-[#961A1C] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
          {searchDraft && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchDraft('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <Select
          aria-label="Account status"
          value={status}
          onChange={(v) => setParams({ status: v, page: null })}
          options={STATUS_OPTIONS}
          className="w-40"
        />
        <Select
          aria-label="KYC status"
          value={kyc}
          onChange={(v) => setParams({ kyc: v, page: null })}
          options={KYC_OPTIONS}
          className="w-44"
        />
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline"
          >
            Clear filters
          </button>
        )}
      </FilterBar>

      <div className="contents">
        {isError ? (
          <ErrorState title="Could not load customers" message={errorText} onRetry={() => void refetch()} />
        ) : (
          <Table<RetailUser>
            rowKey={(c) => c.id ?? c.email ?? ''}
            columns={columns}
            dataSource={customers}
            loading={isLoading || isFetching}
            onRow={(c) => ({
              onClick: () => router.push(`/dashboard/retail/customers/${c.id}`),
              className: 'cursor-pointer',
            })}
            locale={{
              // While a fetch is in flight the table has no rows yet; do not claim "empty" under the spinner.
              emptyText: isLoading || isFetching ? (
                <div className="py-16" />
              ) : (
                <EmptyState
                  icon={<Users size={20} />}
                  title={hasFilters ? 'No customers match these filters' : 'No customers yet'}
                  description={hasFilters ? 'Try a different search or clear the filters.' : 'New sign-ups will appear here.'}
                  action={
                    hasFilters ? (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ),
            }}
            pagination={{
              current: page,
              pageSize: size,
              total: totalCount,
              pageSizeOptions: PAGE_SIZES,
              showSizeChanger: true,
              showTotal: (total, range) => `${range[0]}–${range[1]} of ${total.toLocaleString()}`,
              onChange: (p, s) => setParams({ page: p, size: s === 10 ? null : s }),
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading customers…</div>}>
      <CustomersView />
    </Suspense>
  );
}
