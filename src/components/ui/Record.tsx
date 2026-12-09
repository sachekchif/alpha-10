import React from 'react';

/** The icon that identifies a record. No fill: rows stay quiet so the text leads. */
export function Tile({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="flex w-6 shrink-0 items-center justify-center text-[#961A1C]">
      {children}
    </span>
  );
}

/** Category name. */
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap text-[13px] text-gray-800 dark:text-gray-200">{children}</span>;
}

/** A value with a small dot, so only the dot carries colour. */
export function Pill({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'off'; children: React.ReactNode }) {
  const dot = { good: 'bg-emerald-600', warn: 'bg-amber-500', bad: 'bg-red-600', off: 'bg-gray-300' } as const;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-gray-800 dark:text-gray-200">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot[tone]}`} />
      {children}
    </span>
  );
}

/** Whether customers can see this record in the app. */
export function LiveStatus({ live, offLabel = 'Hidden' }: { live?: boolean; offLabel?: string }) {
  return <Pill tone={live ? 'good' : 'off'}>{live ? 'Live' : offLabel}</Pill>;
}
