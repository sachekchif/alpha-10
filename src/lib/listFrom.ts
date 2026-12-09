/**
 * Admin list endpoints answer with a bare array, or an object wrapping it under
 * `items` or `data`. Returns the array, or an empty one for anything else.
 */
export function listFrom<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  const wrapped = raw as { items?: unknown; data?: unknown } | null | undefined;
  if (Array.isArray(wrapped?.items)) return wrapped.items as T[];
  if (Array.isArray(wrapped?.data)) return wrapped.data as T[];
  return [];
}
