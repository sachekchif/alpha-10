/**
 * Display labels for API enum values. The UI never shows raw enum text.
 * Observed API values are documented in
 * docs/superpowers/specs/2026-12-09-retail-api-fields.md
 */

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type Labelled = { label: string; tone: Tone };
export type Direction = 'in' | 'out' | 'neutral';

/** "MutualFundTopUpSubscription" / "not_found" -> sentence case words. */
export function humanizeEnum(value?: string | null): string {
  if (!value) return '';
  const words = String(value)
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function userStatusLabel(status?: string | null): Labelled {
  switch (status) {
    case 'Active':
      return { label: 'Active', tone: 'success' };
    case 'Pending':
      return { label: 'Pending', tone: 'warning' };
    case 'Suspended':
      return { label: 'Suspended', tone: 'danger' };
    case 'Deleted':
      return { label: 'Deleted', tone: 'neutral' };
    default:
      return { label: 'Unknown', tone: 'neutral' };
  }
}

export function kycStatusLabel(status?: string | null): Labelled {
  switch (status) {
    case 'Approved':
      return { label: 'Verified', tone: 'success' };
    case 'Pending':
      return { label: 'Awaiting review', tone: 'warning' };
    case 'Rejected':
      return { label: 'Rejected', tone: 'danger' };
    default:
      return { label: 'Not submitted', tone: 'neutral' };
  }
}

/** AML/CFT customer risk category (Compliance CDD), not investment appetite. */
export function riskLabel(risk?: string | null): Labelled {
  switch (risk) {
    case 'Low':
      return { label: 'Low risk', tone: 'success' };
    case 'Medium':
      return { label: 'Medium risk', tone: 'warning' };
    case 'High':
      return { label: 'High risk', tone: 'danger' };
    default:
      return { label: 'Not assessed', tone: 'neutral' };
  }
}

export function fullName(
  u?: { firstName?: string | null; middleName?: string | null; lastName?: string | null; email?: string | null } | null,
): string {
  if (!u) return 'Unnamed customer';
  const name = [u.firstName, u.middleName, u.lastName]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(' ');
  return name || (u.email || '').trim() || 'Unnamed customer';
}

export function initials(name: string): string {
  const letters = (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]);
  return letters.length ? letters.join('').toUpperCase() : '?';
}

export function formatNaira(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return 'Not available';
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 'Not available';
  return `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const TRANSACTION_TYPES: Record<string, { label: string; direction: Direction }> = {
  CashInflow: { label: 'Deposit', direction: 'in' },
  WalletDebit: { label: 'Wallet debit', direction: 'out' },
  WalletTransfer: { label: 'Wallet transfer', direction: 'out' },
  FixedDepositPlacement: { label: 'Fixed return placement', direction: 'out' },
  MutualFundSubscription: { label: 'Fund subscription', direction: 'out' },
  MutualFundAccountCreationWithSubscription: { label: 'New fund account and subscription', direction: 'out' },
  MutualFundTopUpSubscription: { label: 'Fund top-up', direction: 'out' },
};

export function transactionTypeLabel(type?: string | null): { label: string; direction: Direction } {
  if (!type) return { label: 'Unknown', direction: 'neutral' };
  return TRANSACTION_TYPES[type] ?? { label: humanizeEnum(type), direction: 'neutral' };
}

const TRANSACTION_CATEGORIES: Record<string, string> = {
  FixedDeposit: 'Fixed returns',
  CashDeposit: 'Cash deposit',
  Wallet: 'Wallet',
  MutualFund: 'Mutual funds',
};

export function transactionCategoryLabel(category?: string | null): string {
  if (!category) return 'Unknown';
  return TRANSACTION_CATEGORIES[category] ?? humanizeEnum(category);
}

export function transactionStatusLabel(status?: string | null): Labelled {
  switch (status) {
    case 'Successful':
      return { label: 'Successful', tone: 'success' };
    case 'Pending':
      return { label: 'Pending', tone: 'warning' };
    case 'Failed':
      return { label: 'Failed', tone: 'danger' };
    default:
      return { label: humanizeEnum(status) || 'Unknown', tone: 'neutral' };
  }
}

/** "08 Dec 2026". Missing or unparseable input gives "Not available". */
export function formatDate(value?: string | null): string {
  if (!value) return 'Not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** "08 Dec 2026, 14:05". */
export function formatDateTime(value?: string | null): string {
  if (!value) return 'Not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return `${formatDate(value)}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function yesNo(value?: boolean | null): string {
  if (value === null || value === undefined) return 'Not available';
  return value ? 'Yes' : 'No';
}

/** How long something has been waiting: "Today", "1 day", "3 days". Missing or bad input gives "Not available". */
export function waitingLabel(value?: string | null, now: Date = new Date()): string {
  if (!value) return 'Not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not available';
  const day = 86_400_000;
  const startOf = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  const n = Math.max(0, Math.round((startOf(now) - startOf(d)) / day));
  if (n === 0) return 'Today';
  return n === 1 ? '1 day' : `${n} days`;
}

/** "UCHENNA ANYALENKEYA" → "Uchenna Anyalenkeya". Names that are already mixed case are left alone. */
export function tidyName(name: string): string {
  const n = (name || '').trim();
  if (!n || n !== n.toUpperCase() || n === n.toLowerCase()) return n;
  return n.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** A stable colour slot (0–5) for a name, so each customer keeps the same avatar colour. */
export function avatarSlot(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 6;
}
