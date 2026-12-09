import type { Transfer, TransferListData } from '@/auth/services/retailApi';

/** The API has returned the list under `transfers`, `items` and `data` at different times. */
export function transferRows(data?: TransferListData | null): Transfer[] {
  if (Array.isArray(data?.transfers)) return data.transfers;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

/** Converts a `yyyy-mm-dd` date input to an ISO instant, start of day or end of day. */
export function toApiDate(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** Best readable name for who sent a transfer. */
export function senderName(t?: Transfer | null): string {
  if (!t) return 'Unknown sender';
  const name = [t.customer?.firstName, t.customer?.lastName].filter(Boolean).join(' ');
  return t.senderName || name || t.customer?.username || t.customer?.email || (t.sourceAccount ? `Account ${t.sourceAccount}` : 'Unknown sender');
}

/** First reference the transfer carries. */
export function transferReference(t: Transfer): string | undefined {
  return t.transactionRef || t.ubaReference || t.referenceNumber || t.paymentReference || t.id || undefined;
}
