'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { ArrowUpRight } from 'lucide-react';

import { useAppSelector } from '@/auth/hooks/useReduxHooks';
import { hasFullAccess } from '@/auth/types/auth.types';
import { visibleGroups } from '@/app/dashboard/navConfig';
import {
  useGetAwaitingApprovalQuery,
  useGetLedgerSummaryQuery,
  useGetPendingKycQuery,
} from '@/auth/services/retailApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { listFrom } from '@/lib/listFrom';
import { greeting } from './summary';
import { Queue } from './Queue';

const subscribeNone = () => () => {};

/**
 * The home page. It shows what needs a decision across the platform, then one card per
 * module this person can open (taken from the same list as the sidebar, so it always
 * matches their access). Each module has its own overview page behind its card.
 */
export default function Overview() {
  const user = useAppSelector((s) => s.auth.user);
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);
  const first = (user?.name || user?.email?.split('@')[0] || 'there').split(' ')[0];
  const role = user?.role;
  const modules = visibleGroups({ fullAccess: hasFullAccess(role), roleKnown: Boolean(role) })
    .flatMap((g) => g.entries)
    .filter((e) => e.items && e.items.length > 0);
  const seesRetail = modules.some((m) => m.iconKey === 'retail');

  const kyc = useGetPendingKycQuery(undefined, { skip: !seesRetail });
  const summary = useGetLedgerSummaryQuery(undefined, { skip: !seesRetail });
  const awaiting = useGetAwaitingApprovalQuery('Page=1&PageSize=1', { skip: !seesRetail });

  return (
    <div>
      <PageHeader
        title={mounted ? `${greeting(new Date().getHours())}, ${first}` : 'Overview'}
        description="What needs a decision today, and where to go next."
      />

      {seesRetail && (
        <section
          aria-label="Needs your attention"
          className="grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-2xl bg-[#0c0c0e] md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          <Queue
            label="Identity checks waiting"
            hint="Customers who submitted documents and are waiting for approval"
            value={listFrom(kyc.data?.data).length}
            loading={kyc.isLoading}
            failed={kyc.isError}
            href="/dashboard/retail/kyc"
          />
          <Queue
            label="Transactions awaiting approval"
            hint="Deposits and payments that need a staff decision"
            value={awaiting.data?.data?.totalCount}
            loading={awaiting.isLoading}
            failed={awaiting.isError}
            href="/dashboard/retail/approvals"
          />
          <Queue
            label="Flagged for review"
            hint="Transactions the system marked as worth a second look"
            value={summary.data?.data?.needsReviewCount}
            loading={summary.isLoading}
            failed={summary.isError}
            href="/dashboard/retail/approvals?review=flagged"
          />
        </section>
      )}

      <h2 className="mb-4 mt-9 text-[15px] font-semibold tracking-tight text-gray-900">Your modules</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((m) => {
          const pages = m.items ?? [];
          return (
            <Link
              key={m.label}
              href={pages[0].href}
              className="group flex flex-col justify-between gap-5 rounded-2xl border border-gray-200/80 bg-white p-6 transition hover:border-[#961A1C]/40 hover:bg-[#fbf6f6]"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-gray-900">{m.label}</h3>
                <ArrowUpRight size={18} className="text-gray-300 transition group-hover:text-[#961A1C]" aria-hidden />
              </div>
              <p className="text-sm leading-relaxed text-gray-500">
                {pages
                  .slice(0, 5)
                  .map((p) => p.label)
                  .join(', ')}
                {pages.length > 5 ? ` and ${pages.length - 5} more` : ''}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
