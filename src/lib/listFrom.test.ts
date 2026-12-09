import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listFrom } from './listFrom.ts';

test('listFrom unwraps arrays, items and data, and defaults to empty', () => {
  assert.deepEqual(listFrom([1, 2]), [1, 2]);
  assert.deepEqual(listFrom({ items: [1] }), [1]);
  assert.deepEqual(listFrom({ data: [2] }), [2]);
  assert.deepEqual(listFrom({ items: 'no' }), []);
  assert.deepEqual(listFrom(null), []);
  assert.deepEqual(listFrom(undefined), []);
});
