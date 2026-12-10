'use client';

import { CheckCircle2, Clock, ListChecks, RefreshCw, XCircle } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Pill } from '@/components/ui/Record';
import { useState, type FormEvent } from 'react';
import { Modal } from 'antd';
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

function statusTone(status?: string) {
  const value = status?.toLowerCase();
  if (value === 'successful' || value === 'completed') return 'good' as const;
  if (value === 'pending') return 'warn' as const;
  if (value === 'failed') return 'bad' as const;
  return 'off' as const;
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
  const everything = useGetAdminBillPaymentsQuery(getQueryFilter(EMPTY_FILTERS, 1));
  const successful = useGetAdminBillPaymentsQuery(getQueryFilter({ ...EMPTY_FILTERS, status: 'Successful' }, 1));
  const pending = useGetAdminBillPaymentsQuery(getQueryFilter({ ...EMPTY_FILTERS, status: 'Pending' }, 1));
  const failed = useGetAdminBillPaymentsQuery(getQueryFilter({ ...EMPTY_FILTERS, status: 'Failed' }, 1));
  const counts = [everything, successful, pending, failed];
  const detailQuery = useGetAdminBillPaymentByIdQuery(selectedId ?? '', { skip: !selectedId });
  const response = query.data?.data;
  const payments = response?.items ?? [];
  const totalCount = response?.totalCount ?? 0;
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
    <div className="w-full pb-12">
      <Hero
        title="Bill payments"
        subtitle="Airtime, data and utility payments made by customers."
        loading={counts.some((x) => x.isLoading)}
        error={counts.some((x) => x.isError)}
        actions={
          <button type="button" className="btn-quiet" onClick={() => counts.concat(query).forEach((x) => void x.refetch())}>
            <RefreshCw size={13} className={query.isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
        }
        stats={[
          { label: 'All payments', value: (everything.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Every record received', icon: <ListChecks size={18} /> },
          { label: 'Successful', value: (successful.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Completed', icon: <CheckCircle2 size={18} /> },
          { label: 'Pending', value: (pending.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Still waiting', icon: <Clock size={18} /> },
          { label: 'Failed', value: (failed.data?.data?.totalCount ?? 0).toLocaleString(), hint: 'Did not go through', icon: <XCircle size={18} /> },
        ]}
      />
      <div>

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
            <p>
              {(query.error as { status?: unknown } | undefined)?.status === 404
                ? 'Bill payments are not available yet: the server does not provide this list.'
                : 'Bill payments could not be loaded. Check your connection and try again.'}
            </p>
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
                      <td><Pill tone={statusTone(payment.status)}>{payment.status}</Pill></td>
                      <td className="text-right tabular-nums">{formatAmount(payment.amount, payment.currency || 'NGN')}</td>
                      <td>{payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—'}</td>
                      <td className="max-w-64 truncate" title={payment.failureReason}>{payment.failureReason || '—'}</td>
                      <td><button type="button" className="btn-ink btn-ink--sm" onClick={() => setSelectedId(payment.id)}>Details</button></td>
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
    </div>
  );
}
