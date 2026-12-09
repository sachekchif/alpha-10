'use client';

import {
  useGetAwaitingApprovalQuery,
  useGetLedgerSummaryQuery,
} from '@/auth/services/retailApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { ErrorState } from '@/components/ui/ErrorState';
import { errorMessage } from '@/lib/apiError';
import { formatDateTime, tidyName, transactionCategoryLabel, transactionTypeLabel } from '@/lib/labels';
import { byCurrency, formatMoney, waitedFor } from './summary';
import { CustomerStats } from '@/app/dashboard/retail/customers/_components/CustomerStats';


export default function RetailOverview() {
  const summary = useGetLedgerSummaryQuery();
  const awaiting = useGetAwaitingApprovalQuery('Page=1&PageSize=6');

  const summaryData = summary.data?.data;
  const awaitingData = awaiting.data?.data;
  const totals = summaryData?.totals ?? [];
  const pendingMoney = byCurrency(totals, 'Pending');
  const settledMoney = byCurrency(totals, 'Successful');

  return (
    <div>
      <PageHeader
        title="Retail overview"
        description="Customers, identity checks and investment money for retail banking."
      />

      <div>
        <CustomerStats />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <SectionCard
          className="xl:col-span-3"
          title="Waiting for approval"
          description={
            awaitingData && awaitingData.totalCount > awaitingData.items.length
              ? `Oldest ${awaitingData.items.length} of ${awaitingData.totalCount.toLocaleString()}`
              : undefined
          }
        >
          {awaiting.isLoading ? (
            <div className="space-y-3" aria-label="Loading">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          ) : awaiting.isError ? (
            <ErrorState
              compact
              title="Couldn't load transactions awaiting approval"
              message={errorMessage(awaiting.error)}
              onRetry={() => void awaiting.refetch()}
            />
          ) : !awaitingData || awaitingData.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Nothing is waiting for approval.</p>
          ) : (
            <ul className="-my-1 divide-y divide-gray-100">
              {awaitingData.items.map((t) => {
                const type = transactionTypeLabel(t.transactionType);
                return (
                  <li key={t.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {tidyName(t.customer?.name ?? '') || type.label}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {[t.customer?.name ? type.label : null, transactionCategoryLabel(t.category), formatDateTime(t.transactionDate)].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          type.direction === 'in' ? 'text-emerald-700' : 'text-gray-900'
                        }`}
                      >
                        {formatMoney(t.amount, t.currency)}
                      </span>
                      {t.needsReview ? (
                        <StatusChip label="Flagged" tone="warning" />
                      ) : (
                        <span className="text-xs text-gray-500">Waiting {waitedFor(t.pendingForHours)}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <div className="space-y-6 xl:col-span-2">
          <SectionCard title="Money moved">
            {summary.isLoading ? (
              <div className="h-24 animate-pulse rounded-lg bg-gray-100" aria-label="Loading" />
            ) : summary.isError ? (
              <ErrorState
                compact
                title="Couldn't load the transaction summary"
                message={errorMessage(summary.error)}
                onRetry={() => void summary.refetch()}
              />
            ) : (
              <dl className="space-y-5">
                {(() => {
                  const ngnDone = settledMoney.find((m) => m.currency === 'NGN')?.total ?? 0;
                  const ngnWait = pendingMoney.find((m) => m.currency === 'NGN')?.total ?? 0;
                  const all = ngnDone + ngnWait;
                  if (all <= 0) return null;
                  return (
                    <div aria-label="Share of naira settled versus pending" role="img">
                      <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100">
                        <div className="bg-emerald-500" style={{ width: `${(ngnDone / all) * 100}%` }} />
                        <div className="bg-amber-400" style={{ width: `${(ngnWait / all) * 100}%` }} />
                      </div>
                    </div>
                  );
                })()}
                {[
                  { name: 'Settled', rows: settledMoney, dot: 'bg-emerald-500' },
                  { name: 'Still pending', rows: pendingMoney, dot: 'bg-amber-400' },
                ].map((g) => (
                  <div key={g.name}>
                    <dt className="flex items-center gap-2 text-sm text-gray-500">
                      <span className={`h-2 w-2 rounded-full ${g.dot}`} aria-hidden />
                      {g.name}
                    </dt>
                    {g.rows.length === 0 ? (
                      <dd className="mt-1 text-sm text-gray-400">None</dd>
                    ) : (
                      g.rows.map((r) => (
                        <dd key={r.currency} className="mt-1 flex items-baseline justify-between gap-3">
                          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-gray-900">
                            {formatMoney(r.total, r.currency)}
                          </span>
                          <span className="text-sm text-gray-500">
                            {r.count.toLocaleString()} {r.count === 1 ? 'transaction' : 'transactions'}
                          </span>
                        </dd>
                      ))
                    )}
                  </div>
                ))}
              </dl>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
