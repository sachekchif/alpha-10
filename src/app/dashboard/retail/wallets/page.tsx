'use client';

import { useState, type FormEvent } from 'react';
import { AdminMetric, AdminPageShell, AdminPanel } from '@/components/dashboard/AdminPageShell';
import {
  useGetRetailWalletsQuery,
  type RetailWalletsFilter,
  type Wallet,
} from '@/auth/services/retailApi';

const PAGE_SIZE = 20;

interface WalletFilters {
  search: string;
  status: string;
  minBalance: string;
  maxBalance: string;
  from: string;
  to: string;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
}

const EMPTY_FILTERS: WalletFilters = {
  search: '',
  status: '',
  minBalance: '',
  maxBalance: '',
  from: '',
  to: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
};

function toApiDate(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    if (data && typeof data === 'object') {
      if ('statusMessage' in data && typeof data.statusMessage === 'string') return data.statusMessage;
      if ('message' in data && typeof data.message === 'string') return data.message;
      if ('detail' in data && typeof data.detail === 'string') return data.detail;
    }
  }
  return 'The wallet request failed. Please try again.';
}

function formatAmount(amount?: number, currency = 'NGN'): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function statusStyle(status?: string): string {
  switch (status?.toLowerCase()) {
    case 'active':
      return 'bg-emerald-50 text-emerald-700';
    case 'suspended':
    case 'frozen':
      return 'bg-amber-50 text-amber-800';
    case 'closed':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function getQueryFilter(filters: WalletFilters, page: number): RetailWalletsFilter {
  return {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    status: filters.status || undefined,
    minBalance: filters.minBalance ? Number(filters.minBalance) : undefined,
    maxBalance: filters.maxBalance ? Number(filters.maxBalance) : undefined,
    from: toApiDate(filters.from),
    to: toApiDate(filters.to, true),
    sortBy: filters.sortBy,
    sortDirection: filters.sortDirection,
  };
}

function normalizeWallets(payload: unknown): { items: Wallet[]; totalCount?: number; hasItems: boolean } {
  if (Array.isArray(payload)) {
    return { items: payload as Wallet[], hasItems: true };
  }
  if (!payload || typeof payload !== 'object') {
    return { items: [], hasItems: false };
  }
  const data = payload as { items?: unknown; data?: unknown; totalCount?: unknown };
  const items = Array.isArray(data.items) ? data.items : Array.isArray(data.data) ? data.data : null;
  const totalCount = typeof data.totalCount === 'number' ? data.totalCount : undefined;
  return {
    items: (items ?? []) as Wallet[],
    totalCount,
    hasItems: items !== null,
  };
}

export default function WalletsPage() {
  const [filters, setFilters] = useState<WalletFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<WalletFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const query = useGetRetailWalletsQuery(getQueryFilter(appliedFilters, page));
  const response = query.data?.data;
  const normalized = normalizeWallets(response);
  const totalCount = normalized.totalCount ?? query.data?.totalCount ?? normalized.items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasValidResponse =
    normalized.hasItems &&
    (normalized.totalCount !== undefined || typeof query.data?.totalCount === 'number');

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
    <AdminPageShell
      title="Wallets"
      description="Search and review retail wallets across customer accounts."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          label="Total wallets"
          value={totalCount.toLocaleString()}
          detail="Wallet count returned by the Retail API"
          isLoading={query.isLoading}
        />
      </div>

      <AdminPanel
        title="Wallet directory"
        description="Wallet records and filters are provided by the Global Retail Wallets API."
        actions={<span className="text-sm text-gray-500" aria-live="polite">{totalCount.toLocaleString()} records</span>}
      >
        <form onSubmit={applyFilters} className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-600">Search wallets</span>
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              className="admin-control w-full"
              placeholder="Wallet, customer, email, phone or account"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Status</span>
            <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="admin-control w-full">
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
              <option value="Frozen">Frozen</option>
              <option value="Dormant">Dormant</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Minimum balance</span>
            <input type="number" min="0" step="0.01" value={filters.minBalance} onChange={(event) => setFilters({ ...filters, minBalance: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Maximum balance</span>
            <input type="number" min={filters.minBalance || '0'} step="0.01" value={filters.maxBalance} onChange={(event) => setFilters({ ...filters, maxBalance: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Created from</span>
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => setFilters({ ...filters, from: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Created to</span>
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => setFilters({ ...filters, to: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Sort by</span>
            <select value={filters.sortBy} onChange={(event) => setFilters({ ...filters, sortBy: event.target.value })} className="admin-control w-full">
              <option value="createdAt">Date created</option>
              <option value="balance">Balance</option>
              <option value="walletNumber">Wallet number</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Sort direction</span>
            <select value={filters.sortDirection} onChange={(event) => setFilters({ ...filters, sortDirection: event.target.value as WalletFilters['sortDirection'] })} className="admin-control w-full">
              <option value="desc">Newest / highest first</option>
              <option value="asc">Oldest / lowest first</option>
            </select>
          </label>
          <div className="flex items-end gap-2 xl:col-span-4">
            <button type="submit" className="admin-button admin-button--primary">Apply filters</button>
            <button type="button" className="admin-button" onClick={clearFilters}>Clear</button>
          </div>
        </form>

        {query.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>Wallets could not be loaded: {getErrorMessage(query.error)}</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void query.refetch()}>Retry</button>
          </div>
        ) : query.isLoading ? (
          <div className="space-y-2" aria-label="Loading wallets">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded bg-gray-100" />)}
          </div>
        ) : !hasValidResponse ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
            The wallets API response is incomplete. Confirm that it returns wallet records and a totalCount.
          </p>
        ) : normalized.items.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">No wallets match these filters.</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="platform-table admin-table">
                <thead>
                  <tr>
                    <th>Wallet</th>
                    <th>Customer</th>
                    <th>Account number</th>
                    <th>Status</th>
                    <th className="text-right">Balance</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {normalized.items.map((wallet, index) => (
                    <tr key={wallet.id || `${wallet.walletNumber}-${index}`}>
                      <td className="font-medium">{wallet.walletNumber || wallet.id || '—'}</td>
                      <td>{wallet.customerName || wallet.customerId || wallet.userId || '—'}</td>
                      <td>{wallet.accountNumber || '—'}</td>
                      <td><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyle(wallet.status)}`}>{wallet.status || 'Unknown'}</span></td>
                      <td className="text-right tabular-nums">{formatAmount(wallet.balance, wallet.currency)}</td>
                      <td>{wallet.createdAt ? new Date(wallet.createdAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
              <span>Showing {totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount)} of {totalCount}</span>
              <div className="flex items-center gap-2">
                <button type="button" className="admin-button" disabled={page <= 1 || query.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button type="button" className="admin-button" disabled={page >= totalPages || query.isFetching} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</button>
              </div>
            </div>
          </>
        )}
      </AdminPanel>
    </AdminPageShell>
  );
}
