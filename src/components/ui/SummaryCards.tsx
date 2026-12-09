import React from 'react';
import { StatCard } from './StatCard';

export type Summary = {
  label: string;
  value: number | string;
  hint: string;
  icon: React.ReactNode;
  /** Tailwind classes for the icon chip. */
  tint?: string;
};

/**
 * The row of headline figures at the top of a list page. The first card is featured.
 * One load and error state covers the row, because the figures come from the same request.
 */
export function SummaryCards({
  items,
  loading,
  error,
  onRetry,
}: {
  items: Summary[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div className={`mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 ${items.length > 3 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
      {items.map((item, i) => (
        <StatCard
          key={item.label}
          featured={i === 0}
          label={item.label}
          hint={item.hint}
          value={typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
          loading={loading}
          error={error}
          onRetry={onRetry}
          icon={
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                i === 0 ? 'bg-[#961A1C] text-white' : (item.tint ?? 'bg-gray-100 text-gray-700')
              }`}
            >
              {item.icon}
            </span>
          }
        />
      ))}
    </div>
  );
}
