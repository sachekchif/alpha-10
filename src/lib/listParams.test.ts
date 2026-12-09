import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyPatch, buildListQuery, parseListParams } from './listParams.ts';

const opts = { sizes: [10, 25, 50], filterKeys: ['status', 'kyc'] };

test('bad page and size fall back to defaults', () => {
  const s = parseListParams(new URLSearchParams('page=-3&size=7'), opts);
  assert.equal(s.page, 1);
  assert.equal(s.size, 10);
  assert.equal(parseListParams(new URLSearchParams('page=abc'), opts).page, 1);
  assert.equal(parseListParams(new URLSearchParams('page=2.7'), opts).page, 2);
});

test('unknown keys are ignored when parsing', () => {
  const s = parseListParams(new URLSearchParams('status=Active&evil=1'), opts);
  assert.deepEqual(s.filters, { status: 'Active' });
});

test('default state builds an empty query', () => {
  assert.equal(buildListQuery(parseListParams(new URLSearchParams(''), opts), opts), '');
});

test('round trip is lossless', () => {
  const qs = 'q=samuel&status=Active&size=25&page=2';
  const state = parseListParams(new URLSearchParams(qs), opts);
  assert.deepEqual(state, { page: 2, size: 25, q: 'samuel', filters: { status: 'Active' } });
  assert.deepEqual(
    Object.fromEntries(new URLSearchParams(buildListQuery(state, opts))),
    Object.fromEntries(new URLSearchParams(qs)),
  );
});

test('applyPatch removes empty, null and All, and keeps foreign keys', () => {
  assert.equal(applyPatch('status=Active&tab=x', { status: 'All', page: null }), 'tab=x');
  assert.equal(applyPatch('q=a', { page: 3 }), 'q=a&page=3');
  assert.equal(applyPatch('q=a&page=3', { q: '', page: null }), '');
});
