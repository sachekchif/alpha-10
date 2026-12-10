'use client';

import React from 'react';
import { Building2, Landmark, LineChart, PiggyBank } from 'lucide-react';
import type { ProductSummary } from './usePortfolioSummary';

export type HoldingTab = 'mutual_funds' | 'fixed_returns' | 'bonds' | 'stocks';

export const HOLDING_TABS: { id: HoldingTab; label: string; icon: React.ReactNode }[] = [
  { id: 'mutual_funds', label: 'Mutual funds', icon: <LineChart size={16} /> },
  { id: 'fixed_returns', label: 'Fixed returns', icon: <PiggyBank size={16} /> },
  { id: 'bonds', label: 'Bonds', icon: <Landmark size={16} /> },
  { id: 'stocks', label: 'Stocks', icon: <Building2 size={16} /> },
];

/** One card per product. Click to jump to its holdings. */
export function GroupCards({
  products,
  active,
  onSelect,
}: {
  products: Record<HoldingTab, ProductSummary>;
  active: HoldingTab;
  onSelect: (tab: HoldingTab) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {HOLDING_TABS.map((t) => {
        const p = products[t.id];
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
              {t.label}
            </div>
            <div className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">
              {p.loading ? <span className="block h-7 w-28 animate-pulse rounded bg-gray-100 dark:bg-gray-800" /> : p.value}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{p.loading ? 'Loading…' : p.note}</div>
          </button>
        );
      })}
    </div>
  );
}
