'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { applyPatch, parseListParams, type ListOptions } from './listParams';

export type { ListOptions, ListState } from './listParams';

/**
 * List state that lives in the URL, so a view can be shared and survives a refresh.
 * Search typing is debounced by 300 ms and resets to page 1.
 */
export function useUrlList(opts: ListOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const state = parseListParams(params, opts);

  const set = (patch: Record<string, string | number | null>) => {
    const qs = applyPatch(params.toString(), patch);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const [searchDraft, setSearchDraft] = useState(state.q);
  useEffect(() => {
    if (searchDraft === state.q) return;
    const t = setTimeout(() => set({ q: searchDraft.trim(), page: null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  const clear = () => {
    setSearchDraft('');
    router.replace(pathname, { scroll: false });
  };

  const hasFilters = !!state.q || Object.keys(state.filters).length > 0;
  return { ...state, set, clear, hasFilters, searchDraft, setSearchDraft };
}
