'use client';

import React from 'react';

import {
  useGetReferralsQuery,
  useGetReferredByQuery,
  useGetRetailUserByIdQuery,
  useGetRetailUserKycQuery,
  useGetRiskProfileQuery,
  type ReferralRecord,
} from '@/auth/services/retailApi';
import { CopyField } from '@/components/ui/CopyField';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDate, formatDateTime, fullName, humanizeEnum, riskLabel, userStatusLabel, yesNo } from '@/lib/labels';
import { errorMessage, isNotFound } from '../useCustomer';

const NOTIFICATION_LABELS: [string, string][] = [
  ['pushEnabled', 'Push notifications'],
  ['emailEnabled', 'Email'],
  ['smsEnabled', 'SMS'],
  ['marketingEnabled', 'Marketing messages'],
  ['loginAlertsEnabled', 'Sign-in alerts'],
  ['transactionAlertsEnabled', 'Transaction alerts'],
];

function toList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  const items = (payload as { items?: unknown } | undefined)?.items;
  return Array.isArray(items) ? (items as T[]) : [];
}

export function OverviewSection({ userId }: { userId: string }) {
  // These are already cached by the page header, so no extra requests are made for them.
  const summaryQ = useGetRetailUserByIdQuery(userId);
  const kycQ = useGetRetailUserKycQuery(userId);
  const riskQ = useGetRiskProfileQuery(userId);
  const referralsQ = useGetReferralsQuery(userId);
  const referredByQ = useGetReferredByQuery(userId);

  const summary = summaryQ.data?.data;
  const profile = summary?.profile;
  const account = summary?.customerAccount;
  const prefs = summary?.notificationPreferences as Record<string, unknown> | undefined;
  const kycRecord = (kycQ.data?.data as { kyc?: { customerRiskCategory?: string } } | undefined)?.kyc;
  const risk = riskQ.data?.data;
  const aml = riskLabel(kycRecord?.customerRiskCategory);
  const status = userStatusLabel(profile?.status);

  const referrals = toList<ReferralRecord>(referralsQ.data?.data);
  const referredBy = referredByQ.data?.data as ReferralRecord | undefined;

  if (!profile) {
    return <ErrorState compact title="Customer details are not available" onRetry={() => void summaryQ.refetch()} />;
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <SectionCard title="Personal details">
        <FieldGrid>
          <Field label="Full name" value={fullName(profile)} />
          <Field label="Username" value={profile.username ? `@${profile.username}` : undefined} />
          <Field label="Date of birth" value={profile.dateOfBirth ? formatDate(profile.dateOfBirth) : undefined} />
          <Field label="Gender" value={profile.gender} />
        </FieldGrid>
      </SectionCard>

      <SectionCard title="Contact and address">
        <FieldGrid>
          <Field label="Email" value={profile.email} />
          <Field label="Phone" value={profile.phoneNumber} />
          <Field label="Street" value={profile.addressStreet} />
          <Field label="City" value={profile.addressCity} />
          <Field label="State" value={profile.addressState} />
          <Field label="Country" value={profile.addressCountry} />
        </FieldGrid>
      </SectionCard>

      <SectionCard title="Account">
        <FieldGrid>
          <Field label="Status" value={<StatusChip label={status.label} tone={status.tone} />} />
          <Field label="Joined" value={formatDateTime(profile.createdAt)} />
          <Field label="Last updated" value={formatDateTime(profile.updatedAt)} />
          <Field label="Account officer" value={account?.accountOfficerName} />
          <Field label="Biometric sign-in" value={yesNo(profile.biometricLoginEnabled)} />
          <Field label="Biometrics for transactions" value={yesNo(profile.biometricForTransactionsEnabled)} />
          <Field label="Security questions set" value={yesNo(profile.hasSecurityQuestionsConfigured)} />
          <Field label="Failed sign-in attempts" value={profile.loginAttempts !== undefined ? String(profile.loginAttempts) : undefined} />
        </FieldGrid>
      </SectionCard>

      <SectionCard title="Risk and investor profile" description="Compliance risk and the customer's stated investing preferences.">
        {riskQ.isError && !isNotFound(riskQ.error) ? (
          <ErrorState compact title="Could not load the risk profile" message={errorMessage(riskQ.error)} onRetry={() => void riskQ.refetch()} />
        ) : (
          <FieldGrid>
            <Field label="AML risk category" value={<StatusChip label={aml.label} tone={aml.tone} />} />
            <Field label="Politically exposed person" value={risk ? yesNo(risk.isPep) : undefined} />
            <Field label="Enhanced due diligence" value={risk ? (risk.edd_required ? 'Required' : 'Not required') : undefined} />
            <Field label="Due diligence remarks" value={risk?.edd_remarks ?? undefined} />
            <Field label="Risk appetite" value={humanizeEnum(risk?.risk_appetite) || undefined} />
            <Field label="Investment horizon" value={humanizeEnum(risk?.investment_horizon) || undefined} />
          </FieldGrid>
        )}
      </SectionCard>

      <SectionCard title="Referrals">
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CopyField label="Their referral code" value={profile.referralCode} />
          <Field
            label="Referred by"
            value={
              referredByQ.isLoading
                ? 'Loading…'
                : referredBy?.referredName || referredBy?.referredEmail || (isNotFound(referredByQ.error) ? 'No referrer' : undefined)
            }
            unavailable={referredByQ.isError && !isNotFound(referredByQ.error)}
          />
        </div>
        {referralsQ.isError ? (
          <ErrorState compact title="Could not load referrals" message={errorMessage(referralsQ.error)} onRetry={() => void referralsQ.refetch()} />
        ) : referrals.length === 0 ? (
          <EmptyState title="No referrals yet" description="Nobody has signed up with this customer's code." />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {referrals.map((r, i) => (
              <li key={r.id ?? r.referredUserId ?? i} className="flex items-center justify-between py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900 dark:text-white">{r.referredName || r.referredEmail || 'Unnamed customer'}</p>
                  <p className="text-xs text-gray-500">{r.dateReferred ? formatDate(r.dateReferred) : 'Date not available'}</p>
                </div>
                {r.rewardStatus && <StatusChip label={humanizeEnum(r.rewardStatus)} tone="neutral" />}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Notifications" description="What this customer has chosen to receive.">
        {prefs ? (
          <>
            <FieldGrid>
              {NOTIFICATION_LABELS.map(([key, label]) => (
                <Field key={key} label={label} value={yesNo(typeof prefs[key] === 'boolean' ? (prefs[key] as boolean) : undefined)} />
              ))}
            </FieldGrid>
            {typeof prefs.deliveryFrequency === 'string' && (
              <div className="mt-4">
                <Field label="Delivery frequency" value={humanizeEnum(prefs.deliveryFrequency)} />
              </div>
            )}
          </>
        ) : (
          <EmptyState title="No notification settings" description="This customer has not set any preferences." />
        )}
      </SectionCard>
    </div>
  );
}
