export type ListOptions = {
  /** Allowed page sizes. The first is the default and is left out of the URL. */
  sizes: number[];
  /** Names of the extra filters this list supports. Other keys in the URL are ignored. */
  filterKeys: string[];
};

export type ListState = { page: number; size: number; q: string; filters: Record<string, string> };

/** Reads list state from a query string. Bad or unknown values fall back to defaults. */
export function parseListParams(search: URLSearchParams, opts: ListOptions): ListState {
  const page = Math.max(1, Math.floor(Number(search.get('page'))) || 1);
  const asked = Number(search.get('size'));
  const size = opts.sizes.includes(asked) ? asked : opts.sizes[0];
  const filters: Record<string, string> = {};
  for (const key of opts.filterKeys) {
    const value = search.get(key);
    if (value) filters[key] = value;
  }
  return { page, size, q: search.get('q') ?? '', filters };
}

/** Writes state to a query string, leaving out defaults so URLs stay short and shareable. */
export function buildListQuery(state: ListState, opts: ListOptions): string {
  const out = new URLSearchParams();
  if (state.q) out.set('q', state.q);
  for (const key of opts.filterKeys) {
    const value = state.filters[key];
    if (value) out.set(key, value);
  }
  if (state.size !== opts.sizes[0]) out.set('size', String(state.size));
  if (state.page > 1) out.set('page', String(state.page));
  return out.toString();
}

/**
 * Applies a change to the current query string. `null`, `''` and `'All'` remove a key.
 * Keys this list does not own are preserved.
 */
export function applyPatch(current: string, patch: Record<string, string | number | null>): string {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === '' || value === 'All') next.delete(key);
    else next.set(key, String(value));
  }
  return next.toString();
}
