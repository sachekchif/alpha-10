import { test } from 'node:test';
import assert from 'node:assert/strict';
import { senderName, toApiDate, transferReference, transferRows } from './transfers.ts';

test('transferRows reads any of the three list keys', () => {
  assert.equal(transferRows({ transfers: [{ id: '1' }] }).length, 1);
  assert.equal(transferRows({ items: [{ id: '1' }, { id: '2' }] }).length, 2);
  assert.equal(transferRows({ data: [{ id: '1' }] }).length, 1);
  assert.deepEqual(transferRows(undefined), []);
});

test('toApiDate gives start and end of the chosen day, and nothing for bad input', () => {
  const start = new Date(toApiDate('2026-12-09')!);
  const end = new Date(toApiDate('2026-12-09', true)!);
  assert.equal(start.getHours(), 0);
  assert.equal(end.getHours(), 23);
  assert.equal(toApiDate(''), undefined);
  assert.equal(toApiDate('not-a-date'), undefined);
});

test('senderName prefers the sender, then the customer name, then username', () => {
  assert.equal(senderName({ senderName: 'Ada' }), 'Ada');
  assert.equal(senderName({ customer: { firstName: 'Ada', lastName: 'Obi' } }), 'Ada Obi');
  assert.equal(senderName({ customer: { username: 'ada1' } }), 'ada1');
  assert.equal(senderName({ sourceAccount: '1019' }), 'Account 1019');
  assert.equal(senderName({}), 'Unknown sender');
});

test('transferReference falls through the reference fields', () => {
  assert.equal(transferReference({ id: 'x', transactionRef: 'T1' }), 'T1');
  assert.equal(transferReference({ id: 'x', paymentReference: 'P1' }), 'P1');
  assert.equal(transferReference({ id: 'x' }), 'x');
});
