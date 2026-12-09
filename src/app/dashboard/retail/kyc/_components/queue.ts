import type { PendingKycItem } from '@/auth/services/retailApi';

/** The pending endpoint returns a plain array of `{ profile, kyc }`. Anything else counts as empty. */
export function pendingItems(data: unknown): PendingKycItem[] {
  return Array.isArray(data) ? (data as PendingKycItem[]).filter((i) => i && (i.profile || i.kyc)) : [];
}

/** The customer's user id: the profile id, falling back to the KYC record's `userId`. */
export function itemUserId(item: PendingKycItem): string {
  return item.profile?.id ?? item.kyc?.userId ?? '';
}

/** Case-insensitive match on name, email, phone, BVN, username and customer id. */
export function filterQueue(items: PendingKycItem[], query: string): PendingKycItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((i) => {
    const p = i.profile;
    const hay = [p?.firstName, p?.middleName, p?.lastName, p?.email, p?.phoneNumber, p?.bvn, p?.username, i.kyc?.customerId]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}
