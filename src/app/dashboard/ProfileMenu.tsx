'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, ShieldCheck } from 'lucide-react';

/** "superadmin superadmin" reads as a typo; show each word once. */
export function cleanName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.filter((w, i) => i === 0 || w.toLowerCase() !== words[i - 1].toLowerCase()).join(' ');
}

export function ProfileMenu({
  name,
  email,
  role,
  ready,
  onLogout,
}: {
  name: string;
  email?: string;
  role: string;
  ready: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const shown = cleanName(name);
  const initials = shown
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-3 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 transition hover:border-gray-300 hover:shadow-sm"
      >
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#961A1C] text-[13px] font-semibold tracking-wide text-white">
          {ready ? initials : ''}
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" aria-hidden />
        </span>
        <span className="hidden text-left md:block">
          <span className="block text-sm font-semibold leading-tight text-gray-900">{ready ? shown : ' '}</span>
          <span className="mt-0.5 block text-xs font-medium leading-tight text-[#961A1C]">{ready ? role : ' '}</span>
        </span>
        <ChevronDown size={15} className={`text-gray-400 transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl shadow-black/10"
        >
          <div className="flex items-center gap-3 bg-[#0c0c0e] p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#961A1C] text-sm font-semibold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{shown}</p>
              {email && <p className="truncate text-xs text-white/60">{email}</p>}
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-white">
                <ShieldCheck size={12} aria-hidden /> {role}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <LogOut size={16} aria-hidden /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
