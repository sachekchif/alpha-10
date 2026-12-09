import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  userStatusLabel,
  kycStatusLabel,
  riskLabel,
  fullName,
  initials,
  formatNaira,
  transactionTypeLabel,
  transactionCategoryLabel,
  transactionStatusLabel,
  humanizeEnum,
  waitingLabel,
} from './labels.ts';

test('userStatusLabel maps known and unknown statuses', () => {
  assert.deepEqual(userStatusLabel('Active'), { label: 'Active', tone: 'success' });
  assert.deepEqual(userStatusLabel('Pending'), { label: 'Pending', tone: 'warning' });
  assert.deepEqual(userStatusLabel('Suspended'), { label: 'Suspended', tone: 'danger' });
  assert.deepEqual(userStatusLabel('Deleted'), { label: 'Deleted', tone: 'neutral' });
  assert.equal(userStatusLabel(undefined).label, 'Unknown');
  assert.equal(userStatusLabel('').tone, 'neutral');
});

test('kycStatusLabel uses plain wording', () => {
  assert.deepEqual(kycStatusLabel('Approved'), { label: 'Verified', tone: 'success' });
  assert.deepEqual(kycStatusLabel('Pending'), { label: 'Awaiting review', tone: 'warning' });
  assert.deepEqual(kycStatusLabel('Rejected'), { label: 'Rejected', tone: 'danger' });
  assert.deepEqual(kycStatusLabel(null), { label: 'Not submitted', tone: 'neutral' });
});

test('riskLabel', () => {
  assert.deepEqual(riskLabel('Low'), { label: 'Low risk', tone: 'success' });
  assert.deepEqual(riskLabel('Medium'), { label: 'Medium risk', tone: 'warning' });
  assert.deepEqual(riskLabel('High'), { label: 'High risk', tone: 'danger' });
  assert.deepEqual(riskLabel(undefined), { label: 'Not assessed', tone: 'neutral' });
});

test('fullName falls back to email then placeholder', () => {
  assert.equal(fullName({ firstName: 'Ada', middleName: '', lastName: 'Obi' }), 'Ada Obi');
  assert.equal(fullName({ firstName: '', lastName: '', email: 'a@b.co' }), 'a@b.co');
  assert.equal(fullName({}), 'Unnamed customer');
  assert.equal(fullName(null), 'Unnamed customer');
});

test('initials', () => {
  assert.equal(initials('Ada Obi'), 'AO');
  assert.equal(initials('ada'), 'A');
  assert.equal(initials('Ada Bola Obi'), 'AB');
  assert.equal(initials(''), '?');
});

test('formatNaira', () => {
  assert.equal(formatNaira(undefined), 'Not available');
  assert.equal(formatNaira(null), 'Not available');
  assert.equal(formatNaira('abc'), 'Not available');
  assert.equal(formatNaira(1234.5), '₦1,234.50');
  assert.equal(formatNaira('0'), '₦0.00');
});

test('transaction labels match real API values', () => {
  assert.deepEqual(transactionTypeLabel('CashInflow'), { label: 'Deposit', direction: 'in' });
  assert.equal(transactionTypeLabel('WalletTransfer').direction, 'out');
  assert.equal(transactionTypeLabel('WalletDebit').label, 'Wallet debit');
  assert.equal(transactionTypeLabel('FixedDepositPlacement').label, 'Fixed return placement');
  assert.equal(transactionTypeLabel('MutualFundSubscription').label, 'Fund subscription');
  assert.equal(transactionTypeLabel('MutualFundTopUpSubscription').label, 'Fund top-up');
  assert.deepEqual(transactionTypeLabel('SomeNewType'), { label: 'Some new type', direction: 'neutral' });
  assert.equal(transactionTypeLabel(undefined).label, 'Unknown');
  assert.equal(transactionCategoryLabel('FixedDeposit'), 'Fixed returns');
  assert.equal(transactionCategoryLabel('CashDeposit'), 'Cash deposit');
  assert.equal(transactionCategoryLabel('Wallet'), 'Wallet');
  assert.equal(transactionCategoryLabel('MutualFund'), 'Mutual funds');
  assert.equal(transactionStatusLabel('Successful').tone, 'success');
  assert.equal(transactionStatusLabel('Pending').tone, 'warning');
  assert.equal(transactionStatusLabel('Failed').tone, 'danger');
});

test('humanizeEnum', () => {
  assert.equal(humanizeEnum('MutualFundTopUpSubscription'), 'Mutual fund top up subscription');
  assert.equal(humanizeEnum('not_found'), 'Not found');
  assert.equal(humanizeEnum(null), '');
});

test('formatDate and formatDateTime', async () => {
  const { formatDate, formatDateTime, yesNo } = await import('./labels.ts');
  assert.equal(formatDate('2026-12-08T10:00:00Z'), '08 Dec 2026');
  assert.equal(formatDate(undefined), 'Not available');
  assert.equal(formatDate('not a date'), 'Not available');
  assert.match(formatDateTime('2026-12-08T10:05:00'), /^08 Dec 2026, \d{2}:\d{2}$/);
  assert.equal(formatDateTime(null), 'Not available');
  assert.equal(yesNo(true), 'Yes');
  assert.equal(yesNo(false), 'No');
  assert.equal(yesNo(undefined), 'Not available');
});

test('waitingLabel counts calendar days', () => {
  const now = new Date(2026, 11, 9, 15, 0);
  assert.equal(waitingLabel('2026-12-09T01:00:00', now), 'Today');
  assert.equal(waitingLabel('2026-12-08T23:00:00', now), '1 day');
  assert.equal(waitingLabel('2026-12-06T10:00:00', now), '3 days');
  assert.equal(waitingLabel('2027-01-01', now), 'Today');
  assert.equal(waitingLabel(undefined, now), 'Not available');
  assert.equal(waitingLabel('nope', now), 'Not available');
});

import { avatarSlot, tidyName } from './labels.ts';

test('tidyName fixes all-caps names only', () => {
  assert.equal(tidyName('UCHENNA ANYALENKEYA'), 'Uchenna Anyalenkeya');
  assert.equal(tidyName("O'NEIL-SMITH JOHN"), "O'Neil-Smith John");
  assert.equal(tidyName('Abubakar Muhammad'), 'Abubakar Muhammad');
  assert.equal(tidyName('McDonald'), 'McDonald');
  assert.equal(tidyName(''), '');
});

test('avatarSlot is stable and within range', () => {
  assert.equal(avatarSlot('Ada Obi'), avatarSlot('Ada Obi'));
  for (const n of ['a', 'Ada Obi', 'ZZZ', '']) assert.ok(avatarSlot(n) >= 0 && avatarSlot(n) < 6);
});
