/** The single-fund endpoint answers `{ content, allocations, holdings }`; the page works with one flat fund. */
export function flattenFundDetail<T>(data: unknown): T {
  const raw = data as { content?: object; allocations?: unknown; holdings?: unknown } | undefined;
  if (!raw?.content) return data as T;
  return { ...raw.content, allocations: raw.allocations, holdings: raw.holdings } as T;
}
