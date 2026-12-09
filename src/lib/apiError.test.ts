import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorMessage, isNotFound } from './apiError.ts';

test('errorMessage prefers the server message, then detail, then status', () => {
  assert.equal(errorMessage({ data: { statusMessage: 'Nope', detail: 'd' } }), 'Nope');
  assert.equal(errorMessage({ data: { detail: 'd' } }), 'd');
  assert.equal(errorMessage({ status: 500 }), 'Request failed (500)');
  assert.equal(errorMessage(undefined), undefined);
});

test('isNotFound only for 404', () => {
  assert.equal(isNotFound({ status: 404 }), true);
  assert.equal(isNotFound({ status: 500 }), false);
  assert.equal(isNotFound(undefined), false);
});
