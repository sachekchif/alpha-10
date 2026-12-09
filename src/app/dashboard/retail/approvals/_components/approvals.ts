/** Pure helpers for the approvals page. */

export type ApprovalRow = {
  id: string;
  reference?: string;
  category?: string;
  transactionType?: string;
  amount: number;
  currency: string;
  pendingForHours?: number;
  needsReview?: boolean;
  autoSettles?: boolean;
};

/** The five filters the page supports, written as the API's query string. */
export function approvalsQuery(a: { page: number; pageSize: number; q?: string; category?: string; review?: string }): string {
  const p = new URLSearchParams({ Page: String(a.page), PageSize: String(a.pageSize) });
  if (a.q) p.set('Search', a.q);
  if (a.category) p.set('Category', a.category);
  if (a.review === 'flagged') p.set('NeedsReview', 'true');
  return p.toString();
}

/** Short reference for display: the API's references are long ids. */
export function shortReference(ref?: string): string {
  if (!ref) return 'No reference';
  return ref.length > 12 ? `${ref.slice(0, 8)}…${ref.slice(-4)}` : ref;
}

/** Total amount per currency for the rows shown, never adding currencies together. */
export function totalsByCurrency(rows: Pick<ApprovalRow, 'amount' | 'currency'>[]): { currency: string; total: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.currency, (map.get(r.currency) ?? 0) + r.amount);
  return [...map.entries()].map(([currency, total]) => ({ currency, total }));
}
