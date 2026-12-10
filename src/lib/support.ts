/** Case statuses are written from the customer's side; say plainly who has to act. */
export function waitingLabel(status?: string): string {
  if (status === 'WaitingOnUs') return 'Waiting on us';
  if (status === 'WaitingOnYou') return 'Waiting on customer';
  return status || 'Unknown';
}

/** The API marks the customer's own messages `User`. */
export function isStaffMessage(authorType?: string): boolean {
  return !['user', 'customer'].includes((authorType ?? '').toLowerCase());
}
