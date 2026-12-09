'use client';

import React from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import type { AttentionItem, SectionId } from './useCustomer';
import type { Tone } from '@/lib/labels';

const STYLES: Record<Tone, string> = {
  danger: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300',
  warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300',
  info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  neutral: 'border-gray-200 bg-gray-50 text-gray-700',
};

function ToneIcon({ tone }: { tone: Tone }) {
  if (tone === 'danger') return <ShieldAlert size={16} className="shrink-0" />;
  if (tone === 'warning') return <AlertTriangle size={16} className="shrink-0" />;
  return <Info size={16} className="shrink-0" />;
}

/** Everything that needs a person's attention, most serious first. Renders nothing when clear. */
export function AttentionBanner({
  items,
  onGoTo,
}: {
  items: AttentionItem[];
  onGoTo: (section: SectionId) => void;
}) {
  if (items.length === 0) return null;
  const order: Record<Tone, number> = { danger: 0, warning: 1, info: 2, neutral: 3, success: 4 };
  const sorted = [...items].sort((a, b) => order[a.tone] - order[b.tone]);

  return (
    <ul className="mb-4 space-y-2" aria-label="Needs attention">
      {sorted.map((item) => (
        <li
          key={item.id}
          className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm ${STYLES[item.tone]}`}
        >
          <ToneIcon tone={item.tone} />
          <span className="flex-1">{item.text}</span>
          {item.goTo && item.actionLabel && (
            <button
              type="button"
              onClick={() => onGoTo(item.goTo as SectionId)}
              className="cursor-pointer whitespace-nowrap font-medium underline underline-offset-2 hover:no-underline"
            >
              {item.actionLabel}
            </button>
          )}
          {item.onRetry && (
            <button
              type="button"
              onClick={item.onRetry}
              className="cursor-pointer whitespace-nowrap font-medium underline underline-offset-2 hover:no-underline"
            >
              Try again
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
