'use client';

import { CheckCircle2, Clock, ListChecks, RefreshCw, XCircle } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Pill } from '@/components/ui/Record';
import { useState, type FormEvent } from 'react';
import { Modal } from 'antd';
import {
  useGetAdminTransactionByIdQuery,
  useGetAdminTransactionsQuery,
  type AdminDashboardSegment,
  type AdminTransaction,
  type AdminTransactionsFilter,
} from '@/auth/services/adminApi';

const PAGE_SIZE = 20;

interface TransactionFilters {
  search: string;
  segment: 'all' | 'retail';
  type: string;
  status: string;
  from: string;
  to: string;
  minAmount: string;
  maxAmount: string;
}

const EMPTY_FILTERS: TransactionFilters = {
  search: '',
  segment: 'all',
  type: '',
  status: '',
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
};

function toApiDate(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function formatAmount(amount: number, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function statusTone(status?: string) {
  const value = status?.toLowerCase();
  if (value === 'successful' || value === 'completed') return 'good' as const;
  if (value === 'pending') return 'warn' as const;
  if (value === 'failed') return 'bad' as const;
  return 'off' as const;
}

function getTransactionFilters(filters: TransactionFilters, page: number): AdminTransactionsFilter {
  return {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    segment: filters.segment as AdminDashboardSegment,
    type: filters.type.trim() || undefined,
    status: filters.status || undefined,
    from: toApiDate(filters.from),
    to: toApiDate(filters.to, true),
    minAmount: filters.minAmount ? Number(filters.minAmount) : undefined,
    maxAmount: filters.maxAmount ? Number(filters.maxAmount) : undefined,
    sortBy: 'createdAt',
    sortDirection: 'desc',
  };
}

export default function TransactionsPage() {
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const transactionsQuery = useGetAdminTransactionsQuery(getTransactionFilters(appliedFilters, page));
  const everything = useGetAdminTransactionsQuery(getTransactionFilters(EMPTY_FILTERS, 1));
  const successful = useGetAdminTransactionsQuery(getTransactionFilters({ ...EMPTY_FILTERS, status: 'Successful' }, 1));
  const pending = useGetAdminTransactionsQuery(getTransactionFilters({ ...EMPTY_FILTERS, status: 'Pending' }, 1));
  const failed = useGetAdminTransactionsQuery(getTransactionFilters({ ...EMPTY_FILTERS, status: 'Failed' }, 1));
  const counts = [everything, successful, pending, failed];
  const detailQuery = useGetAdminTransactionByIdQuery(selectedId ?? '', { skip: !selectedId });
  const response = transactionsQuery.data?.data;
  const items = response?.items ?? [];
  const totalCount = response?.totalCount ?? 0;
  const hasValidResponse =
    Boolean(response) &&
    Array.isArray(response?.items) &&
    Number.isFinite(response?.totalCount);
  const selectedTransaction = detailQuery.data?.data;

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters(filters);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  }

  return (
    <div className="w-full pb-12">
      <Hero
        title="Transactions"
        subtitle="Search and review transaction records across the platform."
        loading={counts.some((x) => x.isLoading)}
        error={counts.some((x) => x.isError)}
        actions={
          <button type="button" className="btn-quiet" onClick={() => counts.concat(transactionsQuery).forEach((x) => void x.refetch())}>
            <RefreshCw size={13} className={transactionsQuery.isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
        }
        stats={[
          { label: 'All transactions', value: (everything.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Every record received', icon: <ListChecks size={18} /> },
          { label: 'Successful', value: (successful.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Completed', icon: <CheckCircle2 size={18} /> },
          { label: 'Pending', value: (pending.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Still waiting', icon: <Clock size={18} /> },
          { label: 'Failed', value: (failed.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Did not go through', icon: <XCircle size={18} /> },
        ]}
      />
      <div>

        <form onSubmit={applyFilters} className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-600">Search</span>
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              className="admin-control w-full"
              placeholder="Reference, customer, account or counterparty"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Product area</span>
            <select
              value={filters.segment}
              onChange={(event) => setFilters({ ...filters, segment: event.target.value as TransactionFilters['segment'] })}
              className="admin-control w-full"
            >
              <option value="all">All enabled areas</option>
              <option value="retail">Retail</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilters({ ...filters, status: event.target.value })}
              className="admin-control w-full"
            >
              <option value="">All statuses</option>
              <option value="Successful">Successful</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Transaction type</span>
            <input
              value={filters.type}
              onChange={(event) => setFilters({ ...filters, type: event.target.value })}
              className="admin-control w-full"
              placeholder="Type"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">From date</span>
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => setFilters({ ...filters, from: event.target.value })}
              className="admin-control w-full"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">To date</span>
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => setFilters({ ...filters, to: event.target.value })}
              className="admin-control w-full"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Minimum amount</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={filters.minAmount}
              onChange={(event) => setFilters({ ...filters, minAmount: event.target.value })}
              className="admin-control w-full"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Maximum amount</span>
            <input
              type="number"
              min={filters.minAmount || '0'}
              step="0.01"
              value={filters.maxAmount}
              onChange={(event) => setFilters({ ...filters, maxAmount: event.target.value })}
              className="admin-control w-full"
            />
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="admin-button admin-button--primary">Apply filters</button>
            <button type="button" className="admin-button" onClick={clearFilters}>Clear</button>
          </div>
        </form>

        {transactionsQuery.isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>
              {(transactionsQuery.error as { status?: unknown } | undefined)?.status === 404
                ? 'Transactions are not available yet: the server does not provide this list.'
                : 'Transactions could not be loaded. Check your connection and try again.'}
            </p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void transactionsQuery.refetch()}>
              Retry
            </button>
          </div>
        ) : transactionsQuery.isLoading ? (
          <div className="space-y-2" aria-label="Loading transactions">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-12 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        ) : !hasValidResponse ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
            The transactions API returned an incomplete response. Confirm it includes items and totalCount.
          </p>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">No transactions match these filters.</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="platform-table admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th className="text-right">Amount</th>
                    <th>Date</th>
                    <th> </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((transaction: AdminTransaction) => (
                    <tr key={transaction.id}>
                      <td className="font-medium">{transaction.transactionRef || transaction.id}</td>
                      <td>{transaction.customerName || transaction.customerId || '—'}</td>
                      <td>{transaction.segment}</td>
                      <td>{transaction.type}</td>
                      <td>
                        <Pill tone={statusTone(transaction.status)}>{transaction.status}</Pill>
                      </td>
                      <td className="text-right tabular-nums">{formatAmount(transaction.amount, transaction.currency || 'NGN')}</td>
                      <td>{new Date(transaction.createdAt).toLocaleString()}</td>
                      <td>
                        <button type="button" className="btn-ink btn-ink--sm" onClick={() => setSelectedId(transaction.id)}>
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} pageSize={PAGE_SIZE} total={totalCount} onChange={setPage} />
          </>
        )}
      </div>

      <Modal
        title={selectedTransaction?.transactionRef || 'Transaction details'}
        open={Boolean(selectedId)}
        onCancel={() => setSelectedId(null)}
        footer={null}
        destroyOnHidden
      >
        {detailQuery.isFetching ? (
          <div className="space-y-3 py-4">
            <div className="h-5 animate-pulse rounded bg-gray-100" />
            <div className="h-5 animate-pulse rounded bg-gray-100" />
            <div className="h-5 animate-pulse rounded bg-gray-100" />
          </div>
        ) : detailQuery.isError ? (
          <div className="py-4 text-sm text-red-700" role="alert">
            <p>Transaction details could not be loaded.</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void detailQuery.refetch()}>
              Retry
            </button>
          </div>
        ) : selectedTransaction ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            <Detail label="Reference" value={selectedTransaction.transactionRef || selectedTransaction.id} />
            <Detail label="Segment" value={selectedTransaction.segment} />
            <Detail label="Customer" value={selectedTransaction.customerName || selectedTransaction.customerId} />
            <Detail label="Account" value={selectedTransaction.accountNumber} />
            <Detail label="Counterparty" value={selectedTransaction.counterparty} />
            <Detail label="Type" value={selectedTransaction.type} />
            <Detail label="Status" value={selectedTransaction.status} />
            <Detail label="Amount" value={formatAmount(selectedTransaction.amount, selectedTransaction.currency || 'NGN')} />
            <Detail label="Created" value={new Date(selectedTransaction.createdAt).toLocaleString()} />
            <Detail label="Failure reason" value={selectedTransaction.failureReason} />
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | number }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-gray-900">{value || '—'}</dd>
    </div>
  );
}
