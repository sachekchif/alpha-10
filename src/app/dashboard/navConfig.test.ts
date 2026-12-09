import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { NAV_GROUPS, allNavHrefs, visibleGroups } from './navConfig.ts';

const appDir = join(process.cwd(), 'src', 'app');

test('every nav href has a page', () => {
  const missing = allNavHrefs().filter((href) => !existsSync(join(appDir, href, 'page.tsx')));
  assert.deepEqual(missing, []);
});

test('no href appears twice in the nav', () => {
  const hrefs = allNavHrefs();
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test('full access and unknown role see every group', () => {
  assert.equal(visibleGroups({ fullAccess: true, roleKnown: true }).length, NAV_GROUPS.length);
  assert.equal(visibleGroups({ fullAccess: false, roleKnown: false }).length, NAV_GROUPS.length);
});

test('a known role without full access sees no groups, so no dividers can render', () => {
  assert.deepEqual(visibleGroups({ fullAccess: false, roleKnown: true }), []);
});

test('no group is empty', () => {
  for (const g of NAV_GROUPS) assert.ok(g.entries.length > 0, g.id);
});

import { breadcrumbFor } from './navConfig.ts';

test('breadcrumbFor shows the section and page, including detail pages', () => {
  assert.deepEqual(breadcrumbFor('/dashboard'), ['Overview']);
  assert.deepEqual(breadcrumbFor('/dashboard/retail/customers'), ['Retail Banking', 'Customers']);
  assert.deepEqual(breadcrumbFor('/dashboard/retail/customers/abc-123'), ['Retail Banking', 'Customers']);
  assert.deepEqual(breadcrumbFor('/dashboard/support'), ['Customer Support']);
  assert.deepEqual(breadcrumbFor('/somewhere/else'), []);
});
