import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterQueue, itemUserId, pendingItems } from './queue.ts';

const a = { profile: { id: 'u1', firstName: 'Ada', lastName: 'Obi', email: 'ada@x.com', phoneNumber: '0801', bvn: '2222' }, kyc: { customerId: 'C-1' } };
const b = { profile: { id: 'u2', firstName: 'Tunde', lastName: 'Bello', email: 't@x.com' }, kyc: { userId: 'u2' } };

test('pendingItems accepts only arrays of real items', () => {
  assert.equal(pendingItems([a, b]).length, 2);
  assert.deepEqual(pendingItems({ items: [a] }), []);
  assert.deepEqual(pendingItems(undefined), []);
  assert.equal(pendingItems([a, null, {}]).length, 1);
});

test('filterQueue matches name, email, phone, bvn and customer id', () => {
  assert.equal(filterQueue([a, b], 'ada').length, 1);
  assert.equal(filterQueue([a, b], 'BELLO').length, 1);
  assert.equal(filterQueue([a, b], '0801').length, 1);
  assert.equal(filterQueue([a, b], '2222').length, 1);
  assert.equal(filterQueue([a, b], 'c-1').length, 1);
  assert.equal(filterQueue([a, b], '  ').length, 2);
  assert.equal(filterQueue([a, b], 'zzz').length, 0);
});

test('itemUserId falls back to the kyc record', () => {
  assert.equal(itemUserId(a), 'u1');
  assert.equal(itemUserId({ kyc: { userId: 'u9' } }), 'u9');
  assert.equal(itemUserId({}), '');
});
