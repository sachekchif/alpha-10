import React from 'react';

/** A responsive grid of label/value pairs for detail screens. */
export function FieldGrid({ children, columns = 2 }: { children: React.ReactNode; columns?: 1 | 2 | 3 }) {
  const cols = columns === 1 ? 'grid-cols-1' : columns === 3 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2';
  return <dl className={`grid grid-cols-1 gap-x-6 gap-y-4 ${cols}`}>{children}</dl>;
}

/**
 * One label/value pair. A value that was never filled in reads "Not provided";
 * use `unavailable` when it could not be loaded, which reads "Not available".
 */
export function Field({
  label,
  value,
  unavailable,
  mono,
}: {
  label: string;
  value?: React.ReactNode;
  unavailable?: boolean;
  mono?: boolean;
}) {
  const empty = value === undefined || value === null || value === '';
  return (
    <div className="min-w-0">
      <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd
        className={`mt-0.5 text-sm [overflow-wrap:anywhere] ${mono ? 'font-mono' : ''} ${
          empty ? 'text-gray-400' : 'text-gray-900 dark:text-gray-100'
        }`}
      >
        {empty ? (unavailable ? 'Not available' : 'Not provided') : value}
      </dd>
    </div>
  );
}
