import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approvalsQuery, shortReference, totalsByCurrency } from './approvals.ts';

test('approvalsQuery only sends filters that are set', () => {
  assert.equal(approvalsQuery({ page: 2, pageSize: 10 }), 'Page=2&PageSize=10');
  assert.equal(
    approvalsQuery({ page: 1, pageSize: 25, q: 'ada', category: 'MutualFund', review: 'flagged' }),
    'Page=1&PageSize=25&Search=ada&Category=MutualFund&NeedsReview=true',
  );
  assert.equal(approvalsQuery({ page: 1, pageSize: 10, review: 'all' }), 'Page=1&PageSize=10');
});

test('shortReference shortens long ids and tolerates a missing one', () => {
  assert.equal(shortReference('aa995ddb-94a0-499c'), 'aa995ddb…499c');
  assert.equal(shortReference('ABC123'), 'ABC123');
  assert.equal(shortReference(undefined), 'No reference');
});

test('totalsByCurrency keeps currencies apart', () => {
  assert.deepEqual(
    totalsByCurrency([
      { amount: 10, currency: 'NGN' },
      { amount: 5, currency: 'NGN' },
      { amount: 2, currency: 'USD' },
    ]),
    [{ currency: 'NGN', total: 15 }, { currency: 'USD', total: 2 }],
  );
});
