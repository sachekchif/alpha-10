'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyField({
  label,
  value,
  mono = true,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const has = !!value;

  const copy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable: nothing to do */
    }
  };

  return (
    <div className="min-w-0">
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-0.5 flex items-center gap-1.5">
        <span
          className={`truncate text-sm ${mono ? 'font-mono' : ''} ${
            has ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400'
          }`}
          title={value || undefined}
        >
          {has ? value : 'Not available'}
        </span>
        {has && (
          <button
            type="button"
            onClick={copy}
            aria-label={`Copy ${label}`}
            className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
          </button>
        )}
      </div>
    </div>
  );
}
