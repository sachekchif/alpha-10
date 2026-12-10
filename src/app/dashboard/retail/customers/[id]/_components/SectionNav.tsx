'use client';

import React from 'react';
import { CreditCard, Fingerprint, LayoutGrid, ShieldCheck, TrendingUp } from 'lucide-react';
import type { SectionId } from './useCustomer';

export const SECTIONS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutGrid size={15} /> },
  { id: 'portfolio', label: 'Portfolio', icon: <TrendingUp size={15} /> },
  { id: 'money', label: 'Money', icon: <CreditCard size={15} /> },
  { id: 'identity', label: 'Identity & KYC', icon: <ShieldCheck size={15} /> },
  { id: 'security', label: 'Security & devices', icon: <Fingerprint size={15} /> },
];

export function isSectionId(value: string | null): value is SectionId {
  return SECTIONS.some((s) => s.id === value);
}

export function SectionNav({ active, onChange }: { active: SectionId; onChange: (id: SectionId) => void }) {
  return (
    <div role="tablist" aria-label="Customer sections" className="mb-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-gray-200 dark:border-gray-800">
      {SECTIONS.map((s) => {
        const selected = s.id === active;
        return (
          <button
            key={s.id}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(s.id)}
            className={`-mb-px inline-flex cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              selected
                ? 'border-[#961A1C] text-[#961A1C]'
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
            }`}
          >
            {s.icon}
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
