/**
 * Pure helpers for the Portfolio section. Symplus rows arrive snake_case and
 * Symplus failures arrive inside a 200 response, so both are handled here.
 * Observed shapes: docs/superpowers/specs/2026-12-09-retail-api-fields.md
 */

export type FundHolding = {
  fund_account_id?: string;
  fund_id?: string;
  fund_description?: string;
  account_description?: string;
  fund_currency?: string;
  is_money_market_fund_yesno?: string;
  balance_date?: string;
  account_opened_date?: string;
  balance_quantity?: number;
  cost_price?: number;
  cost_value?: number;
  current_bid_price?: number;
  current_value?: number;
  gain_loss_amount?: number;
  total_accrued_interest?: number;
  outstanding_accrued_interest?: number;
  total_purchase_amount?: number;
  total_sale_amount?: number;
  total_dividend_amount?: number;
  cash_account_description?: string;
};

export type FixedReturnRow = {
  placement_id?: string;
  product_id?: string;
  product_description?: string;
  fund_description?: string;
  currency_id?: string;
  investment_amount?: number;
  current_balance_amount?: number;
  accrued_interest_amount?: number;
  tenor_days?: number;
  maturity_date?: string;
  is_closed_yesno?: string;
};

export type SplitHoldings<T> = { rows: T[]; error?: string };

/**
 * `/mutual-funds` and `/bonds` return `{ localAccounts, symplusHoldings }` where
 * `symplusHoldings` is either the list or `{ error: "..." }` (HTTP 200 either way).
 */
export function splitSymplusHoldings<T>(data: unknown): SplitHoldings<T> {
  const raw = (data as { symplusHoldings?: unknown } | null | undefined)?.symplusHoldings;
  if (Array.isArray(raw)) return { rows: raw as T[] };
  const err = (raw as { error?: unknown } | null | undefined)?.error;
  if (typeof err === 'string' && err) return { rows: [], error: err };
  return { rows: [] };
}

/** Symplus flags come as "YES" / "NO". */
export function isYes(value?: string | boolean | null): boolean {
  if (typeof value === 'boolean') return value;
  return ['YES', 'Y', 'TRUE'].includes(String(value ?? '').trim().toUpperCase());
}

/** Gain or loss as a percentage of cost. Undefined when cost is zero or missing. */
export function gainLossPercent(costValue?: number, gainLoss?: number): number | undefined {
  if (!costValue || gainLoss === undefined || gainLoss === null) return undefined;
  return (gainLoss / costValue) * 100;
}

/** "Matures in 40 days", "Matures today", "Matured 3 days ago". */
export function maturityLabel(date?: string | null, now: Date = new Date()): string {
  if (!date) return 'Not available';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'Not available';
  const day = 86_400_000;
  const startOf = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round((startOf(d) - startOf(now)) / day);
  if (diff === 0) return 'Matures today';
  const n = Math.abs(diff);
  const unit = n === 1 ? 'day' : 'days';
  return diff > 0 ? `Matures in ${n} ${unit}` : `Matured ${n} ${unit} ago`;
}

/** Sum of a numeric field across rows, ignoring missing values. */
export function sumBy<T>(rows: T[], pick: (row: T) => number | undefined): number {
  return rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
}

/** Open placements: how many, their naira balance, and how many are in another currency (left out of the total). */
export function openFixedReturns(rows: FixedReturnRow[]): { count: number; total: number; foreign: number } {
  const open = rows.filter((r) => !isYes(r.is_closed_yesno));
  const foreign = open.filter((r) => /^(usd|gbp|eur)$/i.test(r.currency_id?.trim() ?? ''));
  const naira = open.filter((r) => !foreign.includes(r));
  return { count: open.length, total: sumBy(naira, (r) => r.current_balance_amount), foreign: foreign.length };
}
