import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byCurrency, formatMoney, greeting, waitedFor } from './summary.ts';

test('byCurrency groups one status and never mixes currencies', () => {
  const rows = byCurrency(
    [
      { kind: 'a', status: 'Pending', currency: 'NGN', count: 2, total: 100 },
      { kind: 'b', status: 'Pending', currency: 'NGN', count: 1, total: 50 },
      { kind: 'b', status: 'Pending', currency: 'USD', count: 1, total: 9 },
      { kind: 'b', status: 'Successful', currency: 'NGN', count: 9, total: 999 },
    ],
    'Pending',
  );
  assert.deepEqual(rows, [
    { currency: 'NGN', count: 3, total: 150 },
    { currency: 'USD', count: 1, total: 9 },
  ]);
});

test('formatMoney and helpers', () => {
  assert.equal(formatMoney(1500), '₦1,500.00');
  assert.equal(formatMoney(2, 'USD'), 'USD 2.00');
  assert.equal(greeting(9), 'Good morning');
  assert.equal(greeting(20), 'Good evening');
  assert.equal(waitedFor(0.2), 'Under an hour');
  assert.equal(waitedFor(5), '5 hours');
  assert.equal(waitedFor(49), '2 days');
  assert.equal(waitedFor(undefined), 'Not available');
});
