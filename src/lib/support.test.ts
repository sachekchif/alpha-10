import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStaffMessage, waitingLabel } from './support.ts';

test('waitingLabel says who has to act', () => {
  assert.equal(waitingLabel('WaitingOnUs'), 'Waiting on us');
  assert.equal(waitingLabel('WaitingOnYou'), 'Waiting on customer');
  assert.equal(waitingLabel('Resolved'), 'Resolved');
  assert.equal(waitingLabel(undefined), 'Unknown');
});

test('isStaffMessage treats only the customer as not staff', () => {
  assert.equal(isStaffMessage('User'), false);
  assert.equal(isStaffMessage('Customer'), false);
  assert.equal(isStaffMessage('Admin'), true);
});
