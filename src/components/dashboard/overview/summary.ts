export type LedgerTotal = { kind: string; status: string; currency: string; count: number; total: number };

/** Money formatted with its own currency; naira gets the symbol, others the ISO code. */
export function formatMoney(amount: number, currency = 'NGN'): string {
  const n = amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'NGN' ? `₦${n}` : `${currency} ${n}`;
}

/** Sum of count and total for one status, per currency, so currencies are never added together. */
export function byCurrency(totals: LedgerTotal[], status: string): { currency: string; count: number; total: number }[] {
  const map = new Map<string, { currency: string; count: number; total: number }>();
  for (const t of totals) {
    if (t.status !== status) continue;
    const row = map.get(t.currency) ?? { currency: t.currency, count: 0, total: 0 };
    row.count += t.count;
    row.total += t.total;
    map.set(t.currency, row);
  }
  return [...map.values()];
}

/** "Good morning" etc. from a local hour. */
export function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "3 hours", "1 day"; for transactions that have been waiting. */
export function waitedFor(hours?: number): string {
  if (hours === undefined || !Number.isFinite(hours)) return 'Not available';
  if (hours < 1) return 'Under an hour';
  if (hours < 24) return `${Math.floor(hours)} ${Math.floor(hours) === 1 ? 'hour' : 'hours'}`;
  const d = Math.floor(hours / 24);
  return `${d} ${d === 1 ? 'day' : 'days'}`;
}
