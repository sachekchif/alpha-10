'use client';

import React, { useState } from 'react';

import { useGetPortfolioGroupsQuery, type PortfolioGroupsPayload } from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { errorMessage } from '../useCustomer';
import { FundDrawer } from './portfolio/FundDrawer';
import { GroupCards, type HoldingTab } from './portfolio/GroupCards';
import { HoldingsTabs } from './portfolio/HoldingsTabs';
import type { FundHolding } from './portfolio/portfolioData';
import { SymplusPanel } from './portfolio/SymplusPanel';

export function PortfolioSection({ userId }: { userId: string }) {
  const [tab, setTab] = useState<HoldingTab>('mutual_funds');
  const [fund, setFund] = useState<FundHolding | null>(null);
  const groupsQ = useGetPortfolioGroupsQuery(userId);
  const payload = groupsQ.data?.data as unknown as PortfolioGroupsPayload | undefined;

  return (
    <div className="space-y-5">
      {groupsQ.isError ? (
        <ErrorState compact title="Could not load the portfolio summary" message={errorMessage(groupsQ.error)} onRetry={() => void groupsQ.refetch()} />
      ) : (
        <GroupCards payload={payload} active={tab} onSelect={setTab} />
      )}
      <HoldingsTabs userId={userId} active={tab} onChange={setTab} onOpenFund={setFund} />
      <SymplusPanel userId={userId} />
      <FundDrawer userId={userId} fund={fund} onClose={() => setFund(null)} />
    </div>
  );
}
