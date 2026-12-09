'use client';

import React from 'react';
import { CopyField } from '@/components/ui/CopyField';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { fullName, initials, kycStatusLabel, riskLabel, userStatusLabel } from '@/lib/labels';
import { CustomerActions } from '../../_components/CustomerActions';
import type { useCustomer } from './useCustomer';

type Customer = ReturnType<typeof useCustomer>;

export function CustomerHeader({ c }: { c: Customer }) {
  const profile = c.profile;
  const name = fullName(profile);
  const status = userStatusLabel(profile?.status);
  const kyc = kycStatusLabel(c.kycStatus);
  const risk = riskLabel(c.riskCategory);

  return (
    <>
      <PageHeader
        backHref="/dashboard/retail/customers"
        backLabel="All customers"
        title={
          <span className="flex items-center gap-3">
            {profile?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photoUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#961A1C]/10 text-base font-semibold text-[#961A1C]"
              >
                {initials(name)}
              </span>
            )}
            <span className="min-w-0 truncate">{name}</span>
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-2 pt-1">
            <StatusChip label={`Account ${status.label.toLowerCase()}`} tone={status.tone} />
            <StatusChip label={`KYC: ${kyc.label.toLowerCase()}`} tone={kyc.tone} />
            <StatusChip label={risk.label} tone={risk.tone} title="AML/CFT customer risk category" />
          </span>
        }
        actions={profile ? <CustomerActions customer={profile} hideView label="Actions" onDone={() => void c.summaryQ.refetch()} /> : undefined}
      />
      <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-2 xl:grid-cols-4 dark:border-gray-800 dark:bg-gray-900">
        <CopyField label="Email" value={profile?.email} mono={false} />
        <CopyField label="Phone" value={profile?.phoneNumber} />
        <CopyField label="Symplus customer ID" value={c.symplusId} />
        <CopyField label="Virtual account number" value={c.summary?.virtualAccount?.vNuban} />
      </div>
    </>
  );
}
