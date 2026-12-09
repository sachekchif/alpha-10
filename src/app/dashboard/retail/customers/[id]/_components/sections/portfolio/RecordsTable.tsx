import React from 'react';
import { formatNaira, humanizeEnum } from '@/lib/labels';

/**
 * Renders rows whose columns are not known ahead of time (Symplus responses we
 * have not seen populated). Columns come from the first row's keys; money-like
 * keys are formatted as naira, nested values are skipped.
 */
export function RecordsTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (rows.length === 0) return null;
  const columns = Object.keys(rows[0]).filter((k) => {
    const v = rows[0][k];
    return v === null || typeof v !== 'object';
  });
  const isMoney = (k: string) => /amount|balance|value|price|interest|charge|fee|penalty/i.test(k);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-xs text-gray-500 dark:border-gray-800">
            {columns.map((k) => (
              <th key={k} className="whitespace-nowrap px-3 py-2 font-medium">
                {humanizeEnum(k)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
              {columns.map((k) => {
                const v = row[k];
                const text =
                  v === null || v === undefined || v === ''
                    ? '—'
                    : typeof v === 'number' && isMoney(k)
                      ? formatNaira(v)
                      : String(v);
                return (
                  <td key={k} className="whitespace-nowrap px-3 py-2 text-gray-800 dark:text-gray-200">
                    {text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
