'use client';

import { useState, type FormEvent } from 'react';
import { AdminMetric, AdminPageShell, AdminPanel } from '@/components/dashboard/AdminPageShell';
import {
  useGetRetailVirtualAccountsQuery,
  type RetailVirtualAccountsFilter,
  type VirtualAccount,
} from '@/auth/services/retailApi';

const PAGE_SIZE = 20;

interface VirtualAccountFilters {
  search: string;
  status: string;
  customerId: string;
  from: string;
  to: string;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
}

const EMPTY_FILTERS: VirtualAccountFilters = {
  search: '',
  status: '',
  customerId: '',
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
  return 'The virtual-account request failed. Please try again.';
}

function getQueryFilter(filters: VirtualAccountFilters, page: number): RetailVirtualAccountsFilter {
  return {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    status: filters.status || undefined,
    customerId: filters.customerId.trim() || undefined,
    from: toApiDate(filters.from),
    to: toApiDate(filters.to, true),
    sortBy: filters.sortBy,
    sortDirection: filters.sortDirection,
  };
}

function normalizeAccounts(payload: unknown): { items: VirtualAccount[]; totalCount?: number; hasItems: boolean } {
  if (Array.isArray(payload)) return { items: payload as VirtualAccount[], hasItems: true };
  if (!payload || typeof payload !== 'object') return { items: [], hasItems: false };
  const data = payload as { items?: unknown; data?: unknown; totalCount?: unknown };
  const items = Array.isArray(data.items) ? data.items : Array.isArray(data.data) ? data.data : null;
  const totalCount = typeof data.totalCount === 'number' ? data.totalCount : undefined;
  return { items: (items ?? []) as VirtualAccount[], totalCount, hasItems: items !== null };
}

export default function VirtualAccountsPage() {
  const [filters, setFilters] = useState<VirtualAccountFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<VirtualAccountFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const query = useGetRetailVirtualAccountsQuery(getQueryFilter(appliedFilters, page));
  const response = query.data?.data;
  const normalized = normalizeAccounts(response);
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
      title="Virtual accounts"
      description="Search and review virtual accounts assigned to Retail customers."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          label="Total virtual accounts"
          value={totalCount.toLocaleString()}
          detail="Account count returned by the Retail API"
          isLoading={query.isLoading}
        />
      </div>

      <AdminPanel
        title="Virtual-account directory"
        description="Account records and filters are provided by the Global Retail Virtual Accounts API."
        actions={<span className="text-sm text-gray-500" aria-live="polite">{totalCount.toLocaleString()} records</span>}
      >
        <form onSubmit={applyFilters} className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-600">Search accounts</span>
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              className="admin-control w-full"
              placeholder="Account number, customer, email, phone or bank"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Status</span>
            <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="admin-control w-full">
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Customer ID</span>
            <input type="search" value={filters.customerId} onChange={(event) => setFilters({ ...filters, customerId: event.target.value })} className="admin-control w-full" placeholder="Customer ID" />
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
              <option value="accountNumber">Account number</option>
              <option value="bankName">Bank</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Sort direction</span>
            <select value={filters.sortDirection} onChange={(event) => setFilters({ ...filters, sortDirection: event.target.value as VirtualAccountFilters['sortDirection'] })} className="admin-control w-full">
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          </label>
          <div className="flex items-end gap-2 xl:col-span-4">
            <button type="submit" className="admin-button admin-button--primary">Apply filters</button>
            <button type="button" className="admin-button" onClick={clearFilters}>Clear</button>
          </div>
        </form>

        {query.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>Virtual accounts could not be loaded: {getErrorMessage(query.error)}</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void query.refetch()}>Retry</button>
          </div>
        ) : query.isLoading ? (
          <div className="space-y-2" aria-label="Loading virtual accounts">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded bg-gray-100" />)}
          </div>
        ) : !hasValidResponse ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
            The virtual accounts API response is incomplete. Confirm that it returns account records and a totalCount.
          </p>
        ) : normalized.items.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">No virtual accounts match these filters.</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="platform-table admin-table">
                <thead>
                  <tr>
                    <th>Account number</th>
                    <th>Customer</th>
                    <th>Customer ID</th>
                    <th>Bank / provider</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {normalized.items.map((account, index) => (
                    <tr key={account.id || `${account.accountNumber}-${index}`}>
                      <td className="font-medium">{account.accountNumber || account.vNuban || '—'}</td>
                      <td>{account.accountName || [account.firstName, account.lastName].filter(Boolean).join(' ') || account.email || '—'}</td>
                      <td>{account.customerId || account.userId || '—'}</td>
                      <td>{account.bankName || account.productType || '—'}</td>
                      <td><span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">{account.status || 'Unknown'}</span></td>
                      <td>{account.createdAt ? new Date(account.createdAt).toLocaleString() : '—'}</td>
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
