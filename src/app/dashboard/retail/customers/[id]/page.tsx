'use client';

import React, { Suspense } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';

import { ErrorState } from '@/components/ui/ErrorState';
import { AttentionBanner } from './_components/AttentionBanner';
import { CustomerHeader } from './_components/CustomerHeader';
import { OverviewSection } from './_components/sections/OverviewSection';
import { IdentitySection } from './_components/sections/IdentitySection';
import { MoneySection } from './_components/sections/MoneySection';
import { SecuritySection } from './_components/sections/SecuritySection';
import { PortfolioSection } from './_components/sections/PortfolioSection';
import { SectionNav, SECTIONS, isSectionId } from './_components/SectionNav';
import { SummaryRow } from './_components/SummaryRow';
import { errorMessage, isNotFound, useCustomer, type SectionId } from './_components/useCustomer';

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-label="Loading customer">
      <div className="h-12 w-72 rounded bg-gray-200 dark:bg-gray-800" />
      <div className="h-20 rounded-xl bg-gray-200 dark:bg-gray-800" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-gray-200 dark:bg-gray-800" />
        ))}
      </div>
    </div>
  );
}

function CustomerView() {
  const params = useParams<{ id: string }>();
  const userId = params?.id ?? '';
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const raw = search.get('section');
  const section: SectionId = isSectionId(raw) ? raw : 'overview';

  const goTo = (id: SectionId) => {
    const next = new URLSearchParams(search.toString());
    if (id === 'overview') next.delete('section');
    else next.set('section', id);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const c = useCustomer(userId);

  if (c.summaryQ.isLoading) return <PageSkeleton />;

  if (c.summaryQ.isError || !c.profile) {
    const missing = isNotFound(c.summaryQ.error);
    return (
      <ErrorState
        title={missing ? 'Customer not found' : 'Could not load this customer'}
        message={missing ? 'This customer does not exist or was removed.' : errorMessage(c.summaryQ.error)}
        onRetry={missing ? undefined : () => void c.summaryQ.refetch()}
      />
    );
  }

  return (
    <div className="pb-12">
      <CustomerHeader c={c} />
      <AttentionBanner items={c.attention} onGoTo={goTo} />
      <SummaryRow c={c} />
      <SectionNav active={section} onChange={goTo} />
      <div role="tabpanel" aria-label={SECTIONS.find((s) => s.id === section)?.label}>
        {section === 'overview' ? (
          <OverviewSection userId={userId} />
        ) : section === 'portfolio' ? (
          <PortfolioSection userId={userId} />
        ) : section === 'money' ? (
          <MoneySection userId={userId} />
        ) : section === 'identity' ? (
          <IdentitySection userId={userId} />
        ) : (
          <SecuritySection userId={userId} />
        )}
      </div>
    </div>
  );
}

export default function CustomerDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CustomerView />
    </Suspense>
  );
}
