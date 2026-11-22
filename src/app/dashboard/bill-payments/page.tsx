'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from 'antd';
import { AdminMetric, AdminPageShell, AdminPanel } from '@/components/dashboard/AdminPageShell';
import {
  useGetAdminBillPaymentByIdQuery,
  useGetAdminBillPaymentsQuery,
  type AdminBillPayment,
  type AdminBillPaymentsFilter,
} from '@/auth/services/adminApi';

const PAGE_SIZE = 20;

interface BillPaymentFilters {
  search: string;
  status: string;
  provider: string;
  from: string;
  to: string;
  minAmount: string;
  maxAmount: string;
}

const EMPTY_FILTERS: BillPaymentFilters = {
  search: '',
  status: '',
  provider: '',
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

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    if (data && typeof data === 'object') {
      if ('statusMessage' in data && typeof data.statusMessage === 'string') return data.statusMessage;
      if ('message' in data && typeof data.message === 'string') return data.message;
      if ('detail' in data && typeof data.detail === 'string') return data.detail;
    }
  }
  return 'The bill-payment request failed. Please try again.';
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
    case 'successful':
    case 'completed':
      return 'bg-emerald-50 text-emerald-700';
    case 'pending':
    case 'processing':
      return 'bg-amber-50 text-amber-800';
    case 'failed':
    case 'reversed':
      return 'bg-red-50 text-red-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function getQueryFilter(filters: BillPaymentFilters, page: number): AdminBillPaymentsFilter {
  return {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    status: filters.status || undefined,
    provider: filters.provider.trim() || undefined,
    from: toApiDate(filters.from),
    to: toApiDate(filters.to, true),
    minAmount: filters.minAmount ? Number(filters.minAmount) : undefined,
    maxAmount: filters.maxAmount ? Number(filters.maxAmount) : undefined,
    sortBy: 'createdAt',
    sortDirection: 'desc',
  };
}

function BillPaymentDetail({ label, value }: { label: string; value?: string | number }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-gray-900">{value || '—'}</dd>
    </div>
  );
}

export default function BillPaymentsPage() {
  const [filters, setFilters] = useState<BillPaymentFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<BillPaymentFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useGetAdminBillPaymentsQuery(getQueryFilter(appliedFilters, page));
  const detailQuery = useGetAdminBillPaymentByIdQuery(selectedId ?? '', { skip: !selectedId });
  const response = query.data?.data;
  const payments = response?.items ?? [];
  const totalCount = response?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasValidResponse =
    Boolean(response) &&
    Array.isArray(response?.items) &&
    Number.isFinite(response?.totalCount);
  const selectedPayment: AdminBillPayment | undefined = detailQuery.data?.data;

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
      title="Bill payments"
      description="Search and review bill-payment records received from the payment provider."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          label="Bill-payment records"
          value={totalCount.toLocaleString()}
          detail="Total returned by the Admin API for these filters"
          isLoading={query.isLoading}
        />
      </div>

      <AdminPanel
        title="Bill-payment ledger"
        description="Monitor customer, provider, amount, status, and provider failure details."
        actions={<span className="text-sm text-gray-500" aria-live="polite">{totalCount.toLocaleString()} records</span>}
      >
        <form onSubmit={applyFilters} className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-600">Search payments</span>
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              className="admin-control w-full"
              placeholder="Reference, customer, biller or service"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Status</span>
            <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="admin-control w-full">
              <option value="">All statuses</option>
              <option value="Successful">Successful</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Reversed">Reversed</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Provider / biller</span>
            <input type="search" value={filters.provider} onChange={(event) => setFilters({ ...filters, provider: event.target.value })} className="admin-control w-full" placeholder="Provider name" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">From date</span>
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => setFilters({ ...filters, from: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">To date</span>
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => setFilters({ ...filters, to: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Minimum amount</span>
            <input type="number" min="0" step="0.01" value={filters.minAmount} onChange={(event) => setFilters({ ...filters, minAmount: event.target.value })} className="admin-control w-full" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Maximum amount</span>
            <input type="number" min={filters.minAmount || '0'} step="0.01" value={filters.maxAmount} onChange={(event) => setFilters({ ...filters, maxAmount: event.target.value })} className="admin-control w-full" />
          </label>
          <div className="flex items-end gap-2 xl:col-span-4">
            <button type="submit" className="admin-button admin-button--primary">Apply filters</button>
            <button type="button" className="admin-button" onClick={clearFilters}>Clear</button>
          </div>
        </form>

        {query.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>Bill payments could not be loaded: {getErrorMessage(query.error)}</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void query.refetch()}>Retry</button>
          </div>
        ) : query.isLoading ? (
          <div className="space-y-2" aria-label="Loading bill payments">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded bg-gray-100" />)}
          </div>
        ) : !hasValidResponse ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
            The bill-payments API returned an incomplete response. Confirm it includes items and totalCount.
          </p>
        ) : payments.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">No bill payments match these filters.</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="platform-table admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Service / provider</th>
                    <th>Status</th>
                    <th className="text-right">Amount</th>
                    <th>Date</th>
                    <th>Failure details</th>
                    <th> </th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="font-medium">{payment.transactionRef || payment.id}</td>
                      <td>{payment.customerName || payment.customerId || '—'}</td>
                      <td>{[payment.service, payment.provider].filter(Boolean).join(' · ') || '—'}</td>
                      <td><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyle(payment.status)}`}>{payment.status}</span></td>
                      <td className="text-right tabular-nums">{formatAmount(payment.amount, payment.currency || 'NGN')}</td>
                      <td>{payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—'}</td>
                      <td className="max-w-64 truncate" title={payment.failureReason}>{payment.failureReason || '—'}</td>
                      <td><button type="button" className="font-semibold text-[#961A1C] hover:underline" onClick={() => setSelectedId(payment.id)}>Details</button></td>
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

      <Modal
        title={selectedPayment?.transactionRef || 'Bill-payment details'}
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
            <p>Bill-payment details could not be loaded: {getErrorMessage(detailQuery.error)}</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void detailQuery.refetch()}>Retry</button>
          </div>
        ) : selectedPayment ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            <BillPaymentDetail label="Reference" value={selectedPayment.transactionRef || selectedPayment.id} />
            <BillPaymentDetail label="Customer" value={selectedPayment.customerName || selectedPayment.customerId} />
            <BillPaymentDetail label="Service" value={selectedPayment.service} />
            <BillPaymentDetail label="Provider" value={selectedPayment.provider} />
            <BillPaymentDetail label="Status" value={selectedPayment.status} />
            <BillPaymentDetail label="Amount" value={formatAmount(selectedPayment.amount, selectedPayment.currency || 'NGN')} />
            <BillPaymentDetail label="Created" value={selectedPayment.createdAt ? new Date(selectedPayment.createdAt).toLocaleString() : '—'} />
            <BillPaymentDetail label="Failure details" value={selectedPayment.failureReason} />
          </dl>
        ) : null}
      </Modal>
    </AdminPageShell>
  );
}
