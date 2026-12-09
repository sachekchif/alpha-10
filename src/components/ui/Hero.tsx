import React from 'react';

export type HeroStat = { label: string; value: number | string; hint: string; icon: React.ReactNode };

const STAT_COLOURS = ['#961A1C', '#0f8a5f', '#c2410c', '#2f4ce0'];

/** Page header with the title, the page actions and the headline figures in solid colour. */
export function Hero({
  title,
  subtitle,
  actions,
  stats,
  loading,
  error,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  stats: HeroStat[];
  loading?: boolean;
  error?: boolean;
}) {
  return (
    <section className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.03em] text-gray-950 dark:text-white">{title}</h1>
          <p className="mt-2 max-w-[60ch] text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className={`mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 ${stats.length > 3 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        {stats.map((s, i) => (
          <div key={s.label} className="rounded-2xl p-4 text-white" style={{ background: STAT_COLOURS[i % STAT_COLOURS.length] }}>
            <div className="flex items-center justify-between gap-2 text-sm font-semibold">
              <span>{s.label}</span>
              {s.icon}
            </div>
            <div className="mt-2 text-[34px] font-bold leading-none tabular-nums tracking-[-0.03em]">
              {loading ? <span className="block h-8 w-14 animate-pulse rounded bg-white/25" /> : error ? <span className="text-base">Not available</span> : s.value}
            </div>
            <div className="mt-2 text-xs text-white/80">{s.hint}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
