/**
 * Sidebar navigation as data. The layout renders only groups the current
 * user may see, and draws a divider only between groups that both render,
 * so a hidden section never leaves an orphan line behind.
 *
 * Every href here must have a page.tsx (enforced by navConfig.test.ts).
 */

export type NavLeaf = { label: string; href: string; exact?: boolean };

export type NavEntry = {
  label: string;
  /** Key into the icon map in layout.tsx. Kept as a string so this file stays framework-free. */
  iconKey: 'overview' | 'retail' | 'education' | 'admins' | 'support' | 'activity';
  href?: string;
  exact?: boolean;
  items?: NavLeaf[];
};

export type NavAccess = { fullAccess: boolean; roleKnown: boolean };

export type NavGroup = {
  id: string;
  /** Small caption above the group; only the first rendered group shows one. */
  title?: string;
  entries: NavEntry[];
  visible: (access: NavAccess) => boolean;
};

/** SuperAdmin and Control see everything; a session with no role yet keeps today's behaviour. */
const fullAccessOnly = (a: NavAccess) => a.fullAccess || !a.roleKnown;

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'general',
    title: 'General',
    visible: fullAccessOnly,
    entries: [
      { label: 'Overview', iconKey: 'overview', href: '/dashboard', exact: true },
      {
        label: 'Retail Banking',
        iconKey: 'retail',
        items: [
          { label: 'Overview', href: '/dashboard/retail', exact: true },
          { label: 'Customers', href: '/dashboard/retail/customers' },
          { label: 'KYC', href: '/dashboard/retail/kyc' },
          { label: 'Approvals', href: '/dashboard/retail/approvals' },
          { label: 'Mutual Funds', href: '/dashboard/retail/mutual-funds' },
          { label: 'Transfers', href: '/dashboard/retail/transactions' },
          { label: 'Wallets', href: '/dashboard/retail/wallets' },
          { label: 'Virtual Accounts', href: '/dashboard/retail/virtual-accounts' },
          { label: 'Bill Payments', href: '/dashboard/bill-payments' },
          { label: 'Portfolio Settings', href: '/dashboard/retail/portfolio' },
          { label: 'Stock Catalog', href: '/dashboard/retail/stock-catalog' },
          { label: 'Settings', href: '/dashboard/retail/settings' },
        ],
      },
      {
        label: 'Customer Education',
        iconKey: 'education',
        items: [
          { label: 'Overview', href: '/dashboard/learn', exact: true },
          { label: 'Investment Previews', href: '/dashboard/retail/education' },
          { label: 'Articles', href: '/dashboard/learn/articles' },
          { label: 'Topics', href: '/dashboard/learn/topics' },
          { label: 'Glossary', href: '/dashboard/learn/glossary' },
          { label: 'Quiz', href: '/dashboard/learn/quiz' },
          { label: 'Webinars', href: '/dashboard/learn/webinars' },
        ],
      },
    ],
  },
  {
    id: 'administration',
    visible: fullAccessOnly,
    entries: [
      {
        label: 'Admin Management',
        iconKey: 'admins',
        items: [
          { label: 'Admin Users', href: '/dashboard/admins' },
          { label: 'Roles & Permissions', href: '/dashboard/permissions' },
        ],
      },
      { label: 'Customer Support', iconKey: 'support', href: '/dashboard/support' },
      { label: 'Activity Logs', iconKey: 'activity', href: '/dashboard/activity-logs' },
    ],
  },
];

/** Groups the user may see, never empty ones. */
export function visibleGroups(access: NavAccess): NavGroup[] {
  return NAV_GROUPS.filter((g) => g.entries.length > 0 && g.visible(access));
}

/** Every route the nav links to, for tests. */
export function allNavHrefs(): string[] {
  const out: string[] = [];
  for (const g of NAV_GROUPS) {
    for (const e of g.entries) {
      if (e.href) out.push(e.href);
      for (const i of e.items ?? []) out.push(i.href);
    }
  }
  return out;
}

/**
 * Where the current page sits in the nav, for the top bar: ["Retail Banking", "Customers"].
 * Matches the longest nav link that prefixes the path, so detail pages such as
 * /dashboard/retail/customers/123 still show their section. Unknown paths give [].
 */
export function breadcrumbFor(pathname: string): string[] {
  let best: { depth: number; crumbs: string[] } | null = null;
  for (const g of NAV_GROUPS) {
    for (const e of g.entries) {
      const candidates: { href: string; exact?: boolean; crumbs: string[] }[] = [];
      if (e.href) candidates.push({ href: e.href, exact: e.exact, crumbs: [e.label] });
      for (const i of e.items ?? []) candidates.push({ href: i.href, exact: i.exact, crumbs: [e.label, i.label] });
      for (const c of candidates) {
        const hit = c.exact ? pathname === c.href : pathname === c.href || pathname.startsWith(c.href + '/');
        if (hit && (!best || c.href.length > best.depth)) best = { depth: c.href.length, crumbs: c.crumbs };
      }
    }
  }
  return best?.crumbs ?? [];
}
