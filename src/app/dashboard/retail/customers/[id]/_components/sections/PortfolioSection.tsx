'use client';

import React, { useState } from 'react';

import { FundDrawer } from './portfolio/FundDrawer';
import { GroupCards, type HoldingTab } from './portfolio/GroupCards';
import { HoldingsTabs } from './portfolio/HoldingsTabs';
import type { FundHolding } from './portfolio/portfolioData';
import { SymplusPanel } from './portfolio/SymplusPanel';
import { usePortfolioSummary } from './portfolio/usePortfolioSummary';

export function PortfolioSection({ userId }: { userId: string }) {
  const [tab, setTab] = useState<HoldingTab>('mutual_funds');
  const [fund, setFund] = useState<FundHolding | null>(null);
  const { products } = usePortfolioSummary(userId);

  return (
    <div className="space-y-5">
      <GroupCards products={products} active={tab} onSelect={setTab} />
      <HoldingsTabs userId={userId} active={tab} onChange={setTab} onOpenFund={setFund} />
      <SymplusPanel userId={userId} />
      <FundDrawer userId={userId} fund={fund} onClose={() => setFund(null)} />
    </div>
  );
}
