'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Modal, message } from 'antd';
import { ExternalLink, RefreshCw, Search } from 'lucide-react';
import { AdminPageShell, AdminPanel } from '@/components/dashboard/AdminPageShell';
import {
  useGetTransferByIdQuery,
  useGetTransfersQuery,
  useQueryTransferStatusMutation,
  type Transfer,
} from '@/auth/services/retailApi';

type TransferStatusFilter = 'All' | 'Pending' | 'Successful' | 'Failed';

interface TransferFilters {
  search: string;
  status: TransferStatusFilter;
  from: string;
  to: string;
}

const PAGE_SIZE = 10;

function toApiDate(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    if (data && typeof data === 'object' && 'statusMessage' in data && typeof data.statusMessage === 'string') {
      return data.statusMessage;
    }
    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
      return data.message;
    }
    if (data && typeof data === 'object' && 'detail' in data && typeof data.detail === 'string') {
      return data.detail;
    }
    if (data && typeof data === 'object' && 'title' in data && typeof data.title === 'string') {
      return data.title;
    }
  }
  return 'The request failed. Please try again.';
}

function formatAmount(amount?: number | null): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function statusClass(status?: string | null): string {
  switch (status?.toLowerCase()) {
    case 'successful':
      return 'bg-emerald-50 text-emerald-700';
    case 'pending':
      return 'bg-amber-50 text-amber-800';
    case 'failed':
      return 'bg-red-50 text-red-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function getSenderName(transfer?: Transfer | null): string {
  if (!transfer) return '—';
  const customerName = [transfer.customer?.firstName, transfer.customer?.lastName].filter(Boolean).join(' ');
  return transfer.senderName || customerName || transfer.customer?.username || transfer.customer?.email || transfer.userId || '—';
}

export default function RetailTransactionsPage() {
  const [filters, setFilters] = useState<TransferFilters>({
    search: '',
    status: 'All',
    from: '',
    to: '',
  });
  const [appliedFilters, setAppliedFilters] = useState<TransferFilters>(filters);
  const [page, setPage] = useState(1);
  const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(null);
  const [requeryTransfer, setRequeryTransfer] = useState<string | null>(null);
  const transferDetails = useGetTransferByIdQuery(selectedTransfer?.id ?? '', {
    skip: !selectedTransfer?.id,
  });

  const query = useGetTransfersQuery({
    page,
    pageSize: PAGE_SIZE,
    search: appliedFilters.search || undefined,
    status: appliedFilters.status === 'All' ? undefined : appliedFilters.status,
    from: toApiDate(appliedFilters.from),
    to: toApiDate(appliedFilters.to, true),
  });
  const [queryStatus, { isLoading: isQueryingStatus }] = useQueryTransferStatusMutation();
  const responseData = query.data?.data;

  const transfers = useMemo(() => {
    if (Array.isArray(responseData?.transfers)) return responseData.transfers;
    if (Array.isArray(responseData?.items)) return responseData.items;
    if (Array.isArray(responseData?.data)) return responseData.data;
    return [];
  }, [responseData]);

  const totalCount = responseData?.totalCount ?? query.data?.totalCount ?? transfers.length;
  const currentPage = responseData?.page ?? page;
  const responsePageSize = responseData?.pageSize ?? PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(totalCount / responsePageSize));
  const detailTransfer = transferDetails.data?.data ?? selectedTransfer;

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters(filters);
  }

  function clearFilters() {
    const cleared: TransferFilters = { search: '', status: 'All', from: '', to: '' };
    setFilters(cleared);
    setAppliedFilters(cleared);
    setPage(1);
  }

  async function requeryStatus(transferId: string) {
    setRequeryTransfer(transferId);
    try {
      await queryStatus(transferId).unwrap();
      message.success('Transfer status refreshed.');
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setRequeryTransfer(null);
    }
  }

  return (
    <AdminPageShell
      title="Retail transactions"
      description="Search and review transfer records, then refresh a transfer status when needed."
    >
      <AdminPanel
        title="Transfer directory"
        description="Results are loaded from the Retail transfers API."
        actions={
          <span className="text-sm text-gray-500" aria-live="polite">
            {query.isFetching ? 'Updating…' : `${totalCount.toLocaleString()} records`}
          </span>
        }
      >
        <form onSubmit={applyFilters} className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-600">Search transfers</span>
            <span className="relative block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={filters.search}
                onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                className="admin-control w-full pl-9"
                placeholder="Reference, customer or account"
              />
            </span>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilters({ ...filters, status: event.target.value as TransferStatusFilter })}
              className="admin-control w-full"
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Successful">Successful</option>
              <option value="Failed">Failed</option>
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">From</span>
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => setFilters({ ...filters, from: event.target.value })}
              className="admin-control w-full"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">To</span>
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => setFilters({ ...filters, to: event.target.value })}
              className="admin-control w-full"
            />
          </label>

          <div className="flex items-end gap-2 xl:col-span-5">
            <button type="submit" className="admin-button admin-button--primary">
              Apply filters
            </button>
            <button type="button" className="admin-button" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </form>

        {query.isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>Transactions could not be loaded: {getErrorMessage(query.error)}</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void query.refetch()}>
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="platform-table admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Sender</th>
                    <th>Beneficiary</th>
                    <th>Bank / code</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody aria-busy={query.isLoading}>
                  {query.isLoading ? (
                    Array.from({ length: 5 }, (_, index) => (
                      <tr key={index} aria-hidden="true">
                        {Array.from({ length: 8 }, (_, cellIndex) => (
                          <td key={cellIndex}>
                            <span className="block h-4 animate-pulse rounded bg-gray-100" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : transfers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-500">
                        No transfers match these filters.
                      </td>
                    </tr>
                  ) : (
                    transfers.map((transfer) => (
                      <tr key={transfer.id}>
                        <td>
                          <span className="font-medium">
                            {transfer.transactionRef || transfer.ubaReference || transfer.referenceNumber || transfer.paymentReference || transfer.id || '—'}
                          </span>
                          {transfer.ubaReference && transfer.transactionRef && (
                            <span className="mt-1 block text-xs text-gray-500">UBA: {transfer.ubaReference}</span>
                          )}
                        </td>
                        <td>{getSenderName(transfer)}</td>
                        <td>
                          <span className="block">{transfer.destinationAccountName || transfer.beneficiaryAccountName || '—'}</span>
                          <span className="text-xs text-gray-500">{transfer.destinationAccount || transfer.beneficiaryAccountNumber || ''}</span>
                        </td>
                        <td>{transfer.beneficiaryBankName || transfer.destinationBankCode || transfer.beneficiaryBankCode || '—'}</td>
                        <td className="font-medium tabular-nums">{formatAmount(transfer.transferAmount ?? transfer.amount)}</td>
                        <td>
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(transfer.status)}`}>
                            {transfer.status || 'Unknown'}
                          </span>
                          {(transfer.responseCode || transfer.responseMessage) && (
                            <span
                              className="mt-1 block max-w-[240px] truncate text-xs text-gray-500"
                              title={[transfer.responseCode, transfer.responseMessage].filter(Boolean).join(': ')}
                            >
                              {[transfer.responseCode && `Code ${transfer.responseCode}`, transfer.responseMessage].filter(Boolean).join(': ')}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-gray-600">{formatDate(transfer.createdAt)}</td>
                        <td>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              className="admin-button min-h-8 px-2.5 py-1"
                              onClick={() => setSelectedTransfer(transfer)}
                            >
                              Details
                            </button>
                            {transfer.id && transfer.status?.toLowerCase() === 'pending' && (
                              <button
                                type="button"
                                className="admin-button min-h-8 px-2.5 py-1"
                                disabled={isQueryingStatus}
                                onClick={() => void requeryStatus(transfer.id!)}
                                aria-label={`Refresh status for ${transfer.transactionRef || transfer.id}`}
                              >
                                <RefreshCw size={14} className={requeryTransfer === transfer.id ? 'animate-spin' : ''} />
                                {requeryTransfer === transfer.id ? 'Checking…' : 'Requery'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm text-gray-600">
              <span>
                {totalCount === 0 ? 'No records' : `Showing ${(currentPage - 1) * responsePageSize + 1}–${Math.min(currentPage * responsePageSize, totalCount)} of ${totalCount}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="admin-button"
                  disabled={page <= 1 || query.isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <span aria-live="polite">Page {currentPage} of {pageCount}</span>
                <button
                  type="button"
                  className="admin-button"
                  disabled={page >= pageCount || query.isFetching}
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </AdminPanel>

      <Modal
        title="Transfer details"
        open={selectedTransfer !== null}
        onCancel={() => setSelectedTransfer(null)}
        footer={null}
      >
        {transferDetails.isError ? (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
            Transfer details could not be loaded: {getErrorMessage(transferDetails.error)}
          </div>
        ) : transferDetails.isLoading ? (
          <p className="py-6 text-sm text-gray-500" role="status">Loading transfer details…</p>
        ) : selectedTransfer && detailTransfer && (
          <dl className="grid grid-cols-1 gap-4 py-3 sm:grid-cols-2">
            <Detail label="Transaction reference" value={detailTransfer.transactionRef || detailTransfer.id} />
            <Detail label="Sender" value={getSenderName(detailTransfer)} />
            <Detail label="Source account" value={detailTransfer.sourceAccount} />
            <Detail label="Beneficiary" value={detailTransfer.destinationAccountName || detailTransfer.beneficiaryAccountName} />
            <Detail label="Destination account" value={detailTransfer.destinationAccount || detailTransfer.beneficiaryAccountNumber} />
            <Detail label="Bank" value={detailTransfer.beneficiaryBankName} />
            <Detail label="Bank code" value={detailTransfer.destinationBankCode || detailTransfer.beneficiaryBankCode} />
            <Detail label="Amount" value={formatAmount(detailTransfer.transferAmount ?? detailTransfer.amount)} />
            <Detail label="Status" value={detailTransfer.status} />
            <Detail label="Response code" value={detailTransfer.responseCode} />
            <Detail label="Response message" value={detailTransfer.responseMessage} />
            <Detail label="Session ID" value={detailTransfer.sessionId} />
            <Detail label="Reference number" value={detailTransfer.referenceNumber} />
            <Detail label="Payment reference" value={detailTransfer.paymentReference} />
            <Detail label="Narration" value={detailTransfer.narration} />
            <Detail label="Created" value={formatDate(detailTransfer.createdAt)} />
            <Detail label="Updated" value={formatDate(detailTransfer.updatedAt)} />
          </dl>
        )}
        {(selectedTransfer?.userId || selectedTransfer?.customer?.id) && (
          <Link
            href={`/dashboard/retail/customers/${selectedTransfer.userId || selectedTransfer.customer?.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#961A1C] hover:underline"
          >
            Open customer profile <ExternalLink size={14} />
          </Link>
        )}
      </Modal>
    </AdminPageShell>
  );
}

function Detail({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-gray-900">{value === undefined || value === null || value === '' ? '—' : value}</dd>
    </div>
  );
}
