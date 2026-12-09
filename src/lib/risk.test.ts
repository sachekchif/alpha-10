import { test } from 'node:test';
import assert from 'node:assert/strict';
import { riskBadge } from './risk.ts';

test('riskBadge reads the level whether or not the word risk is stored with it', () => {
  assert.deepEqual(riskBadge('Medium Risk'), { label: 'Medium risk', tone: 'warn' });
  assert.deepEqual(riskBadge('Medium'), { label: 'Medium risk', tone: 'warn' });
  assert.deepEqual(riskBadge('Low Risk'), { label: 'Low risk', tone: 'good' });
  assert.deepEqual(riskBadge('high'), { label: 'High risk', tone: 'bad' });
});

test('riskBadge says so when no level is stored', () => {
  assert.deepEqual(riskBadge(undefined), { label: 'Risk not set', tone: 'off' });
});
