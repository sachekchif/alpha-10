'use client';

import {
  useGetRetailUserByIdQuery,
  useGetRetailUserKycQuery,
  useGetRiskProfileQuery,
  useGetSymplusNetworthQuery,
  useGetPortfolioGroupsQuery,
  type PortfolioGroupsPayload,
  type RetailUser,
  type RetailUserSummary,
} from '@/auth/services/retailApi';
import type { Tone } from '@/lib/labels';

export type SectionId = 'overview' | 'portfolio' | 'money' | 'identity' | 'security';

export type AttentionItem = {
  id: string;
  tone: Tone;
  text: string;
  /** Section to jump to when the action is clicked. */
  goTo?: SectionId;
  actionLabel?: string;
  onRetry?: () => void;
};

import { isNotFound } from '@/lib/apiError';

export { errorMessage, isNotFound } from '@/lib/apiError';

/**
 * Everything the header, banner and summary row need, fetched in parallel.
 * Each source fails on its own: a Symplus outage never blanks the page.
 */
export function useCustomer(userId: string) {
  const summaryQ = useGetRetailUserByIdQuery(userId, { skip: !userId });
  const kycQ = useGetRetailUserKycQuery(userId, { skip: !userId });
  const riskQ = useGetRiskProfileQuery(userId, { skip: !userId });
  const networthQ = useGetSymplusNetworthQuery(userId, { skip: !userId });
  const groupsQ = useGetPortfolioGroupsQuery(userId, { skip: !userId });

  const summary: RetailUserSummary | undefined = summaryQ.data?.data;
  const profile: RetailUser | undefined = summary?.profile;
  const kycRecord = (kycQ.data?.data as { kyc?: { status?: string; customerRiskCategory?: string } } | undefined)?.kyc;
  const risk = riskQ.data?.data;
  const groupsPayload = groupsQ.data?.data as unknown as PortfolioGroupsPayload | undefined;

  const kycStatus = kycRecord?.status ?? summary?.kycStatus ?? null;
  const riskCategory = kycRecord?.customerRiskCategory ?? null;
  const kycMissing = isNotFound(kycQ.error);
  const networthFailed = networthQ.isError;
  const refetchNetworth = networthQ.refetch;

  // Cheap to derive on each render; the React Compiler memoises it.
  const attention: AttentionItem[] = (() => {
    const items: AttentionItem[] = [];
    if (profile?.status === 'Suspended') {
      items.push({ id: 'suspended', tone: 'danger', text: 'This account is suspended. The customer cannot sign in.' });
    }
    if (kycStatus === 'Pending') {
      items.push({ id: 'kyc-pending', tone: 'warning', text: 'KYC is waiting for review.', goTo: 'identity', actionLabel: 'Review KYC' });
    } else if (kycStatus === 'Rejected') {
      items.push({ id: 'kyc-rejected', tone: 'danger', text: 'KYC was rejected.', goTo: 'identity', actionLabel: 'See details' });
    } else if (kycMissing && !kycStatus) {
      items.push({ id: 'kyc-missing', tone: 'info', text: 'This customer has not submitted KYC yet.' });
    }
    if (risk?.isPep) {
      items.push({ id: 'pep', tone: 'warning', text: 'Politically exposed person (PEP): extra review applies.', goTo: 'identity', actionLabel: 'Open identity' });
    }
    if (risk?.edd_required) {
      items.push({ id: 'edd', tone: 'warning', text: 'Enhanced due diligence is required.', goTo: 'identity', actionLabel: 'Open identity' });
    }
    if ((profile?.loginAttempts ?? 0) > 0) {
      const n = profile?.loginAttempts ?? 0;
      items.push({ id: 'logins', tone: 'warning', text: `${n} failed sign-in ${n === 1 ? 'attempt' : 'attempts'}.`, goTo: 'security', actionLabel: 'Open security' });
    }
    if (summary?.wallet?.status && summary.wallet.status.toLowerCase().includes('suspend')) {
      items.push({ id: 'wallet', tone: 'warning', text: 'The in-app wallet is suspended.', goTo: 'money', actionLabel: 'Open money' });
    }
    if (networthFailed) {
      items.push({
        id: 'symplus',
        tone: 'info',
        text: 'Symplus figures are unavailable right now. Net worth and holdings may be missing.',
        onRetry: () => void refetchNetworth(),
      });
    }
    return items;
  })();

  return {
    summaryQ,
    kycQ,
    networthQ,
    groupsQ,
    summary,
    profile,
    kycStatus,
    riskCategory,
    risk,
    walletBalance: summary?.wallet?.balance,
    networth: networthQ.data?.data?.netWorthAmount,
    invested: groupsPayload?.total,
    symplusId: summary?.customerId ?? summary?.customerAccount?.customerId,
    attention,
    openItems: attention.filter((a) => a.tone === 'warning' || a.tone === 'danger').length,
  };
}
