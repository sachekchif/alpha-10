import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flattenFundDetail } from './fundDetail.ts';

test('flattenFundDetail lifts the fund out of `content`', () => {
  assert.deepEqual(flattenFundDetail({ content: { id: 'a', displayName: 'Halal' }, allocations: [1], holdings: [2] }), {
    id: 'a',
    displayName: 'Halal',
    allocations: [1],
    holdings: [2],
  });
});

test('flattenFundDetail leaves a flat fund or nothing as it is', () => {
  assert.deepEqual(flattenFundDetail({ id: 'a' }), { id: 'a' });
  assert.equal(flattenFundDetail(undefined), undefined);
});
