import Link from 'next/link';
import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function CorporateCompanyDetailsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <Link
          href="/dashboard/corporate/customers"
          className="mb-3 inline-block text-sm font-medium text-[#961A1C] hover:underline"
        >
          Back to corporate customers
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Corporate Customer Details</h1>
      </div>
      <BackendCapabilityNotice feature="Corporate customer profiles, linked accounts, investment holdings, and audit history" />
    </div>
  );
}
