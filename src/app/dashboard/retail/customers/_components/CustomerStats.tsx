'use client';

import React from 'react';
import { ShieldAlert, UserCheck, UserX, Users } from 'lucide-react';

import { useGetRetailUsersQuery } from '@/auth/services/retailApi';
import { StatCard } from '@/components/ui/StatCard';
import { errorMessage } from '@/lib/apiError';

/**
 * Four headline counts for customers. The API has no summary endpoint, so each count
 * asks for a single record with a filter and reads the total. Each card loads and fails on its own.
 */
export function CustomerStats() {
  const all = useGetRetailUsersQuery({ page: 1, pageSize: 1 });
  const active = useGetRetailUsersQuery({ page: 1, pageSize: 1, status: 'Active' });
  const kyc = useGetRetailUsersQuery({ page: 1, pageSize: 1, kycStatus: 'Pending' });
  const suspended = useGetRetailUsersQuery({ page: 1, pageSize: 1, status: 'Suspended' });

  const card = (
    q: typeof all,
    label: string,
    hint: string,
    icon: React.ReactNode,
    tint: string,
    featured?: boolean,
  ) => (
    <StatCard
      label={label}
      featured={featured}
      hint={hint}
      icon={<span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>{icon}</span>}
      value={(q.data?.data?.totalCount ?? 0).toLocaleString()}
      loading={q.isLoading}
      error={q.isError}
      errorDetail={q.isError ? errorMessage(q.error) : undefined}
      onRetry={() => void q.refetch()}
    />
  );

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {card(all, 'Total customers', 'Everyone who has signed up', <Users size={18} />, 'bg-[#961A1C] text-white', true)}
      {card(active, 'Active', 'Can sign in and transact', <UserCheck size={18} />, 'bg-emerald-100 text-emerald-700')}
      {card(kyc, 'Identity check pending', 'Waiting for a staff decision', <ShieldAlert size={18} />, 'bg-amber-100 text-amber-700')}
      {card(suspended, 'Suspended', 'Blocked from signing in', <UserX size={18} />, 'bg-slate-200 text-slate-700')}
    </div>
  );
}
