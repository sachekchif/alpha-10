'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AdminDashboardPeriod,
  AdminDashboardSegment,
  useGetAdminDashboardOverviewQuery,
  useGetAdminTransactionFlowQuery,
} from '@/auth/services/adminApi';
import { AdminMetric, AdminPageShell, AdminPanel } from './AdminPageShell';

type ChartRange = '24H' | '7D' | '30D' | '90D';

const RANGE_CONFIG: Record<ChartRange, { durationMs: number; interval: 'hour' | 'day' | 'week' }> = {
  '24H': { durationMs: 24 * 60 * 60 * 1000, interval: 'hour' },
  '7D': { durationMs: 7 * 24 * 60 * 60 * 1000, interval: 'day' },
  '30D': { durationMs: 30 * 24 * 60 * 60 * 1000, interval: 'day' },
  '90D': { durationMs: 90 * 24 * 60 * 60 * 1000, interval: 'week' },
};

function formatCurrency(value: number, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatBucket(value: string, range: ChartRange) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-NG', {
    ...(range === '24H' ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }),
  }).format(date);
}

function formatChange(value?: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}% vs previous period`;
}

function toApiDate(value: string, endOfDay = false) {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export default function GeneralOverview() {
  const [period, setPeriod] = useState<AdminDashboardPeriod>('month');
  const [segment, setSegment] = useState<AdminDashboardSegment>('all');
  const [overviewFrom, setOverviewFrom] = useState('');
  const [overviewTo, setOverviewTo] = useState('');
  const [range, setRange] = useState<ChartRange>('7D');
  const rangeConfig = RANGE_CONFIG[range];
  const hasCustomDates = period !== 'custom' || Boolean(overviewFrom && overviewTo);
  const chartWindow = useMemo(() => {
    const to = new Date();
    return {
      from: new Date(to.getTime() - rangeConfig.durationMs).toISOString(),
      to: to.toISOString(),
    };
  }, [rangeConfig.durationMs]);

  const overview = useGetAdminDashboardOverviewQuery(
    {
      period,
      segment,
      from: period === 'custom' ? toApiDate(overviewFrom) : undefined,
      to: period === 'custom' ? toApiDate(overviewTo, true) : undefined,
    },
    { skip: !hasCustomDates },
  );
  const flow = useGetAdminTransactionFlowQuery({
    ...chartWindow,
    interval: rangeConfig.interval,
    segment,
  });
  const metrics = overview.data?.data;
  const hasValidMetrics =
    Boolean(metrics) &&
    Number.isFinite(metrics?.customers?.total) &&
    Number.isFinite(metrics?.transactions?.totalCount) &&
    Number.isFinite(metrics?.transactions?.totalValue) &&
    Number.isFinite(metrics?.cashflow?.net);
  const hasValidFlow = Array.isArray(flow.data?.data?.points) && Boolean(flow.data?.data?.currency);
  const chartData = useMemo(
    () => (flow.data?.data?.points ?? []).map((point) => ({
      ...point,
      label: formatBucket(point.timestamp, range),
    })),
    [flow.data, range],
  );
  const workflows = [
    { title: 'Retail customers', description: 'Find customers and review account access.', href: '/dashboard/retail/customers' },
    { title: 'KYC review', description: 'Review pending identity verification submissions.', href: '/dashboard/retail/kyc' },
    { title: 'Retail transfers', description: 'Review transfers and refresh pending statuses.', href: '/dashboard/retail/transactions' },
    { title: 'Retail wallets', description: 'Search wallet records across Retail customers.', href: '/dashboard/retail/wallets' },
    { title: 'Virtual accounts', description: 'Search assigned virtual accounts across Retail customers.', href: '/dashboard/retail/virtual-accounts' },
    { title: 'Bill payments', description: 'Review bill-payment records and provider failure details.', href: '/dashboard/bill-payments' },
    { title: 'Customer support', description: 'Manage customer cases through the existing support workflow.', href: '/dashboard/support' },
    { title: 'Admin users', description: 'View and manage administrator accounts.', href: '/dashboard/admins' },
    { title: 'Activity logs', description: 'Review recorded administrative actions.', href: '/dashboard/activity-logs' },
  ];

  return (
    <AdminPageShell
      title="Admin overview"
      description="Operational totals and transaction flow for the enabled General and Retail areas."
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="grid gap-1 text-xs font-medium text-gray-600">
          Reporting area
          <select
            value={segment}
            onChange={(event) => setSegment(event.target.value as AdminDashboardSegment)}
            className="admin-control min-w-40"
          >
            <option value="all">All enabled areas</option>
            <option value="retail">Retail</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-gray-600">
          Summary period
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value as AdminDashboardPeriod)}
            className="admin-control min-w-36"
          >
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        {period === 'custom' && (
          <>
            <label className="grid gap-1 text-xs font-medium text-gray-600">
              From
              <input
                type="date"
                value={overviewFrom}
                max={overviewTo || undefined}
                onChange={(event) => setOverviewFrom(event.target.value)}
                className="admin-control"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-gray-600">
              To
              <input
                type="date"
                value={overviewTo}
                min={overviewFrom || undefined}
                onChange={(event) => setOverviewTo(event.target.value)}
                className="admin-control"
              />
            </label>
          </>
        )}
      </div>

      {overview.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          <p>Dashboard summary could not be loaded from the Admin API.</p>
          <button type="button" className="mt-2 font-semibold underline" onClick={() => void overview.refetch()}>
            Retry summary
          </button>
        </div>
      )}
      {period === 'custom' && !hasCustomDates && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Select both dates to load the custom reporting period.
        </p>
      )}
      {!overview.isError && hasCustomDates && !overview.isLoading && !hasValidMetrics && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
          The dashboard API returned an incomplete summary. Check the response contract before using these figures.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          label="Customers"
          value={metrics?.customers.total.toLocaleString()}
          detail={metrics
            ? `${metrics.customers.active.toLocaleString()} active · ${metrics.customers.pending.toLocaleString()} pending${formatChange(metrics.previousPeriod?.customerCountChangePercent) ? ` · ${formatChange(metrics.previousPeriod?.customerCountChangePercent)}` : ''}`
            : 'Registered customers'}
          isLoading={overview.isLoading}
        />
        <AdminMetric
          label="Transactions"
          value={metrics?.transactions.totalCount.toLocaleString()}
          detail={metrics
            ? `${metrics.transactions.successfulCount.toLocaleString()} successful${formatChange(metrics.previousPeriod?.transactionCountChangePercent) ? ` · ${formatChange(metrics.previousPeriod?.transactionCountChangePercent)}` : ''}`
            : 'Successful and pending activity'}
          isLoading={overview.isLoading}
        />
        <AdminMetric
          label="Transaction value"
          value={metrics ? formatCurrency(metrics.transactions.totalValue, metrics.cashflow.currency) : undefined}
          detail={metrics
            ? `${metrics.transactions.failedCount.toLocaleString()} failed${formatChange(metrics.previousPeriod?.totalValueChangePercent) ? ` · ${formatChange(metrics.previousPeriod?.totalValueChangePercent)}` : ''}`
            : 'Transaction value in selected period'}
          isLoading={overview.isLoading}
        />
        <AdminMetric
          label="Net flow"
          value={metrics ? formatCurrency(metrics.cashflow.net, metrics.cashflow.currency) : undefined}
          detail={metrics ? `In ${formatCurrency(metrics.cashflow.inflow, metrics.cashflow.currency)} · Out ${formatCurrency(metrics.cashflow.outflow, metrics.cashflow.currency)}` : 'Selected period'}
          isLoading={overview.isLoading}
        />
      </div>

      <AdminPanel
        title="Transaction flow"
        description="Incoming and outgoing transaction value from the selected period."
        actions={
          <div className="flex gap-1" aria-label="Chart date range">
            {(['24H', '7D', '30D', '90D'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                aria-pressed={range === option}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                  range === option ? 'border-[#961A1C] bg-red-50 text-[#961A1C]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        }
      >
        {flow.isError ? (
          <div className="py-10 text-center text-sm text-red-700" role="alert">
            <p>Transaction-flow data could not be loaded.</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => void flow.refetch()}>
              Retry chart
            </button>
          </div>
        ) : flow.isLoading ? (
          <div className="h-72 animate-pulse rounded bg-gray-100" aria-label="Loading transaction-flow chart" />
        ) : !hasValidFlow ? (
          <p className="py-10 text-center text-sm text-amber-800" role="alert">
            The transaction-flow API returned an incomplete response.
          </p>
        ) : chartData.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-500">No transaction-flow data for this range.</p>
        ) : (
          <div className="h-72 w-full" aria-label="Incoming and outgoing transaction flow">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={288}>
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(value: number) => value.toLocaleString()} />
                <Tooltip formatter={(value) => formatCurrency(Number(value), flow.data?.data?.currency)} />
                <Area type="monotone" dataKey="inflow" name="Inflow" stroke="#16845b" fill="#16845b" fillOpacity={0.12} />
                <Area type="monotone" dataKey="outflow" name="Outflow" stroke="#961a1c" fill="#961a1c" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </AdminPanel>

      <AdminPanel title="Available workflows" description="Open an operational area to review or manage records.">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {workflows.map((workflow) => (
            <Link
              key={workflow.href}
              href={workflow.href}
              className="rounded-lg border border-gray-200 p-4 transition-colors hover:border-gray-300 hover:bg-gray-50"
            >
              <span className="text-sm font-semibold text-gray-900">{workflow.title}</span>
              <p className="mt-1 text-sm leading-5 text-gray-600">{workflow.description}</p>
            </Link>
          ))}
        </div>
      </AdminPanel>
    </AdminPageShell>
  );
}
