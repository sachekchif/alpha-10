import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractList, extractPermissions, extractStockGroups, extractStockImages, extractStockItems, permissionKey } from './normalize.ts';

test('extractList unwraps the common response wrappers', () => {
  assert.deepEqual(extractList([1]), [1]);
  assert.deepEqual(extractList({ data: [2] }), [2]);
  assert.deepEqual(extractList({ data: { items: [3] } }), [3]);
  assert.deepEqual(extractList({ groups: [4] }), [4]);
  assert.deepEqual(extractList(null), []);
  assert.deepEqual(extractList({ data: 'x' }), []);
});

test('extractStockGroups sorts by sortOrder and defaults isActive to true', () => {
  const out = extractStockGroups([
    { id: 'b', code: 'US', title: 'US Stocks', displayOrder: 2, kinds: [{ id: 'k2', code: 'ETF', sortOrder: 2 }, { id: 'k1', code: 'EQ', name: 'Equities', sortOrder: 1, isActive: false }] },
    { id: 'a', code: 'NGX', name: 'NGX Stocks', sortOrder: 1 },
  ]);
  assert.deepEqual(out.map((g) => g.code), ['NGX', 'US']);
  assert.equal(out[1].name, 'US Stocks');
  assert.equal(out[0].isActive, true);
  assert.deepEqual(out[1].kinds.map((k) => k.code), ['EQ', 'ETF']);
  assert.equal(out[1].kinds[0].isActive, false);
});

test('extractStockItems maps alternative field names', () => {
  const [item] = extractStockItems({ items: [{ itemId: 7, kindId: 'k', code: 'ZENITH', name: 'Zenith Bank', imageBase64: 'data:x' }] });
  assert.equal(item.id, '7');
  assert.equal(item.stockCode, 'ZENITH');
  assert.equal(item.displayName, 'Zenith Bank');
  assert.equal(item.imageUrl, 'data:x');
});

test('extractStockImages reads both array and map shapes', () => {
  assert.deepEqual(extractStockImages({ images: [{ code: 'B', url: 'u2' }, { stockCode: 'A', imageUrl: 'u1' }, { url: 'nocode' }] }), [
    { stockCode: 'A', imageUrl: 'u1' },
    { stockCode: 'B', imageUrl: 'u2' },
  ]);
  assert.deepEqual(extractStockImages({ B: 'u2', A: 'u1' }), [
    { stockCode: 'A', imageUrl: 'u1' },
    { stockCode: 'B', imageUrl: 'u2' },
  ]);
  assert.deepEqual(extractStockImages(undefined), []);
});

test('extractPermissions handles flat, grouped and map shapes', () => {
  const flat = extractPermissions([{ role: 'Admin', action: 'Learn.View', allowed: true }]);
  assert.equal(flat.allowed[permissionKey('Admin', 'Learn.View')], true);
  const grouped = extractPermissions({ roles: [{ role: 'Control', permissions: ['A.Read', { action: 'A.Write', allowed: false }] }] });
  assert.equal(grouped.allowed[permissionKey('Control', 'A.Read')], true);
  assert.equal(grouped.allowed[permissionKey('Control', 'A.Write')], false);
  const map = extractPermissions({ SuperAdmin: { 'X.Y': true }, Admin: { 'X.Y': false } });
  assert.equal(map.roles[0], 'SuperAdmin');
  assert.equal(map.allowed[permissionKey('Admin', 'X.Y')], false);
});
