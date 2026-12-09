import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export function Queue({
  label,
  hint,
  value,
  loading,
  failed,
  href,
}: {
  label: string;
  hint: string;
  value?: number;
  loading: boolean;
  failed: boolean;
  href?: string;
}) {
  const body = (
    <div className="group flex h-full flex-col justify-between gap-6 p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium text-white/90">
          {!loading && !failed && (value ?? 0) > 0 && (
            <span className="h-2 w-2 rounded-full bg-[#e5393b] shadow-[0_0_0_4px_rgba(229,57,59,0.18)]" aria-hidden />
          )}
          {label}
        </span>
        {href && (
          <ArrowUpRight size={16} className="text-white/30 transition group-hover:text-white" aria-hidden />
        )}
      </div>
      <div>
        <div className="text-6xl font-semibold tabular-nums tracking-[-0.04em] text-white">
          {loading ? (
            <span className="block h-14 w-16 animate-pulse rounded bg-white/10" aria-label="Loading" />
          ) : failed ? (
            <span className="text-2xl font-medium text-white/40">Not available</span>
          ) : (
            (value ?? 0).toLocaleString()
          )}
        </div>
        <p className="mt-3 text-sm text-white/55">{hint}</p>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block transition hover:bg-white/5">
      {body}
    </Link>
  ) : (
    body
  );
}
