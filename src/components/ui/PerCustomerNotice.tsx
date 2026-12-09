import React from 'react';
import Link from 'next/link';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';

/**
 * For pages whose all-customers list does not exist in the API yet. Says so plainly
 * and points staff to where the information does live, instead of an empty table.
 */
export function PerCustomerNotice({
  title,
  what,
  where,
}: {
  title: string;
  what: string;
  where: string;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <PageHeader title={title} />
      <SectionCard title={`${what} are viewed one customer at a time`}>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          The Retail API does not provide a list of every customer&apos;s {what.toLowerCase()} yet, so there is nothing to
          search here. {where}
        </p>
        <Link
          href="/dashboard/retail/customers"
          className="mt-4 inline-block rounded-md bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Go to Customers
        </Link>
      </SectionCard>
    </div>
  );
}
