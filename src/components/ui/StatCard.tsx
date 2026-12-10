import React from 'react';
import { RefreshCw } from 'lucide-react';

export function StatCard({
  label,
  value,
  hint,
  icon,
  loading,
  error,
  errorDetail,
  onRetry,
  featured,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  loading?: boolean;
  /** When true the value is replaced by "Not available" and a retry link. */
  error?: boolean;
  /** Upstream message, tucked behind a native disclosure so it is not shouted at staff. */
  errorDetail?: string;
  onRetry?: () => void;
  /** The headline card of a row: solid black, so the page has one thing that stands out. */
  featured?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        featured
          ? 'border-[#0c0c0e] bg-[#0c0c0e] text-white'
          : 'border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900'
      }`}
    >
      <div className={`flex items-center justify-between text-sm font-medium ${featured ? 'text-white/80' : 'text-gray-600 dark:text-gray-400'}`}>
        <span>{label}</span>
        {icon && <span>{icon}</span>}
      </div>
      <div
        className={`mt-4 min-h-8 font-semibold tabular-nums tracking-[-0.03em] [overflow-wrap:anywhere] ${featured ? 'text-white' : 'text-gray-900 dark:text-white'} ${
          typeof value === 'string' && value.length > 16 ? 'text-base' : typeof value === 'string' && value.length > 11 ? 'text-2xl' : 'text-[32px] leading-none'
        }`}
      >
        {loading ? (
          <span className="block h-7 w-28 animate-pulse rounded bg-gray-200 dark:bg-gray-700" aria-label="Loading" />
        ) : error ? (
          <span className="text-base font-medium text-gray-400">Not available</span>
        ) : (
          value
        )}
      </div>
      {error && !loading ? (
        <div className="mt-1 text-xs text-gray-500">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#961A1C] hover:underline"
            >
              <RefreshCw size={11} /> Retry
            </button>
          )}
          {errorDetail && (
            <details className="mt-1">
              <summary className="cursor-pointer select-none text-gray-400">Details</summary>
              <p className="mt-1 break-words text-gray-500">{errorDetail}</p>
            </details>
          )}
        </div>
      ) : (
        hint && <div className={`mt-2 text-xs ${featured ? 'text-white/55' : 'text-gray-500 dark:text-gray-400'}`}>{hint}</div>
      )}
    </div>
  );
}
