'use client';

import React from 'react';
import { Building2, Landmark, LineChart, PiggyBank } from 'lucide-react';
import { formatNaira } from '@/lib/labels';
import type { PortfolioGroupsPayload } from '@/auth/services/retailApi';

export type HoldingTab = 'mutual_funds' | 'fixed_returns' | 'bonds' | 'stocks';

export const HOLDING_TABS: { id: HoldingTab; label: string; icon: React.ReactNode }[] = [
  { id: 'mutual_funds', label: 'Mutual funds', icon: <LineChart size={16} /> },
  { id: 'fixed_returns', label: 'Fixed returns', icon: <PiggyBank size={16} /> },
  { id: 'bonds', label: 'Bonds', icon: <Landmark size={16} /> },
  { id: 'stocks', label: 'Stocks', icon: <Building2 size={16} /> },
];

/** One card per product group the API reports, plus an empty card for the others. Click to jump to its holdings. */
export function GroupCards({
  payload,
  active,
  onSelect,
}: {
  payload?: PortfolioGroupsPayload;
  active: HoldingTab;
  onSelect: (tab: HoldingTab) => void;
}) {
  const byCode = new Map((payload?.groups ?? []).map((g) => [g.code, g]));
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {HOLDING_TABS.map((t) => {
        const g = byCode.get(t.id);
        const selected = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            aria-pressed={selected}
            className={`cursor-pointer rounded-xl border p-4 text-left shadow-xs transition-colors ${
              selected
                ? 'border-[#961A1C] bg-[#961A1C]/5'
                : 'border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900'
            }`}
          >
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              {t.icon}
              {g?.title || t.label}
            </div>
            <div className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">
              {g ? formatNaira(g.currentValue) : '—'}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {g
                ? `${g.investmentCount ?? 0} ${g.investmentCount === 1 ? 'investment' : 'investments'}`
                : 'None counted'}
            </div>
          </button>
        );
      })}
    </div>
  );
}
