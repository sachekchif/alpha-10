'use client';

import Link from 'next/link';
import {
  useGetAdminUsersQuery,
} from '@/auth/services/adminApi';
import {
  useGetPendingKycQuery,
  useGetRetailUsersQuery,
  useGetTransfersQuery,
} from '@/auth/services/retailApi';
import { AdminMetric, AdminPageShell, AdminPanel } from './AdminPageShell';

interface OperationalOverviewProps {
  scope: 'general' | 'retail';
}

function getPendingKycCount(value: unknown): number | undefined {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === 'object') {
    const response = value as { items?: unknown[]; data?: unknown[]; totalCount?: number };
    if (typeof response.totalCount === 'number') return response.totalCount;
    if (Array.isArray(response.items)) return response.items.length;
    if (Array.isArray(response.data)) return response.data.length;
  }
  return undefined;
}

export default function OperationalOverview({ scope }: OperationalOverviewProps) {
  const isGeneral = scope === 'general';
  const customers = useGetRetailUsersQuery({ page: 1, pageSize: 1 });
  const pendingKyc = useGetPendingKycQuery();
  const transfers = useGetTransfersQuery({ page: 1, pageSize: 1 });
  const admins = useGetAdminUsersQuery({ pageNumber: 1, pageSize: 1 }, { skip: !isGeneral });

  const customerCount = customers.data?.data?.totalCount ?? customers.data?.totalCount;
  const transferCount = transfers.data?.data?.totalCount ?? transfers.data?.totalCount;
  const kycCount = getPendingKycCount(pendingKyc.data?.data);
  const adminCount = admins.data?.data?.totalCount;

  const workflows = [
    { title: 'Customer directory', description: 'Search customers and manage account access.', href: '/dashboard/retail/customers' },
    { title: 'KYC review', description: 'Review pending identity verification submissions.', href: '/dashboard/retail/kyc' },
    { title: 'Retail transfers', description: 'Inspect transfers and requery pending statuses.', href: '/dashboard/retail/transactions' },
    { title: 'Mutual-fund content', description: 'Manage fund information, allocations and holdings.', href: '/dashboard/retail/mutual-funds' },
    { title: 'Portfolio settings', description: 'Manage portfolio categories and duration options.', href: '/dashboard/retail/portfolio' },
    { title: 'Customer support', description: 'Review cases, update status and contact customers.', href: '/dashboard/support' },
  ];

  return (
    <AdminPageShell
      title={isGeneral ? 'Admin overview' : 'Retail operations'}
      description={
        isGeneral
          ? 'Live operational counts from the connected Admin and Retail APIs.'
          : 'Live operational counts and workflows for retail administration.'
      }
    >
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isGeneral ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        <AdminMetric
          label="Retail customers"
          value={customerCount?.toLocaleString()}
          detail="Registered customer records"
          isLoading={customers.isLoading}
          error={customers.isError ? 'Customer data could not be loaded.' : undefined}
          onRetry={() => void customers.refetch()}
        />
        <AdminMetric
          label="Pending KYC"
          value={kycCount?.toLocaleString()}
          detail="Submissions awaiting review"
          isLoading={pendingKyc.isLoading}
          error={pendingKyc.isError ? 'KYC queue could not be loaded.' : undefined}
          onRetry={() => void pendingKyc.refetch()}
        />
        <AdminMetric
          label="Retail transfers"
          value={transferCount?.toLocaleString()}
          detail="Transfer records in the system"
          isLoading={transfers.isLoading}
          error={transfers.isError ? 'Transfer data could not be loaded.' : undefined}
          onRetry={() => void transfers.refetch()}
        />
        {isGeneral && (
          <AdminMetric
            label="Admin users"
            value={adminCount?.toLocaleString()}
            detail="Registered admin accounts"
            isLoading={admins.isLoading}
            error={admins.isError ? 'Admin-user data could not be loaded.' : undefined}
            onRetry={() => void admins.refetch()}
          />
        )}
      </div>

      <AdminPanel
        title="Available workflows"
        description="These areas are connected to the current admin APIs."
      >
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
          {isGeneral && (
            <>
              <Link
                href="/dashboard/admins"
                className="rounded-lg border border-gray-200 p-4 transition-colors hover:border-gray-300 hover:bg-gray-50"
              >
                <span className="text-sm font-semibold text-gray-900">Admin management</span>
                <p className="mt-1 text-sm leading-5 text-gray-600">View and create admin accounts.</p>
              </Link>
              <Link
                href="/dashboard/activity-logs"
                className="rounded-lg border border-gray-200 p-4 transition-colors hover:border-gray-300 hover:bg-gray-50"
              >
                <span className="text-sm font-semibold text-gray-900">Activity logs</span>
                <p className="mt-1 text-sm leading-5 text-gray-600">Review recorded admin actions.</p>
              </Link>
            </>
          )}
        </div>
      </AdminPanel>

      {isGeneral && (
        <p className="text-sm text-gray-500">
          Corporate-wide metrics and consolidated financial analytics are not shown until their dashboard APIs are available.
        </p>
      )}
    </AdminPageShell>
  );
}
