import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gainLossPercent, isYes, maturityLabel, splitSymplusHoldings, sumBy , openFixedReturns} from './portfolioData.ts';

test('splitSymplusHoldings handles list, error object and nothing', () => {
  assert.deepEqual(splitSymplusHoldings({ symplusHoldings: [{ a: 1 }] }), { rows: [{ a: 1 }] });
  assert.deepEqual(splitSymplusHoldings({ symplusHoldings: { error: 'upstream 401' } }), { rows: [], error: 'upstream 401' });
  assert.deepEqual(splitSymplusHoldings({ symplusHoldings: [] }), { rows: [] });
  assert.deepEqual(splitSymplusHoldings(undefined), { rows: [] });
  assert.deepEqual(splitSymplusHoldings({ symplusHoldings: { error: '' } }), { rows: [] });
});

test('isYes reads Symplus flags', () => {
  assert.equal(isYes('YES'), true);
  assert.equal(isYes('no'), false);
  assert.equal(isYes(undefined), false);
  assert.equal(isYes(true), true);
});

test('gainLossPercent', () => {
  assert.equal(gainLossPercent(1000, 100), 10);
  assert.equal(gainLossPercent(1000, -250), -25);
  assert.equal(gainLossPercent(0, 10), undefined);
  assert.equal(gainLossPercent(undefined, 10), undefined);
});

test('maturityLabel', () => {
  const now = new Date(2026, 11, 9, 15, 0);
  assert.equal(maturityLabel('2026-12-09', now), 'Matures today');
  assert.equal(maturityLabel('2026-12-10', now), 'Matures in 1 day');
  assert.equal(maturityLabel('2027-01-18', now), 'Matures in 40 days');
  assert.equal(maturityLabel('2026-12-06', now), 'Matured 3 days ago');
  assert.equal(maturityLabel(undefined, now), 'Not available');
  assert.equal(maturityLabel('garbage', now), 'Not available');
});

test('sumBy ignores missing values', () => {
  assert.equal(sumBy([{ v: 1 }, { v: undefined }, { v: 2.5 }], (r) => r.v), 3.5);
  assert.equal(sumBy([], () => 1), 0);
});

test('openFixedReturns counts open placements and totals the naira ones', () => {
  const rows = [
    { is_closed_yesno: 'NO', current_balance_amount: 100, currency_id: 'NGN' },
    { is_closed_yesno: 'NO', current_balance_amount: 50 },
    { is_closed_yesno: 'NO', current_balance_amount: 9, currency_id: 'USD' },
    { is_closed_yesno: 'YES', current_balance_amount: 1000 },
  ];
  assert.deepEqual(openFixedReturns(rows), { count: 3, total: 150, foreign: 1 });
});
