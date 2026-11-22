import Link from 'next/link';
import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function RetailCompliancePage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Retail Compliance</h1>
        <p className="mt-1 text-sm text-gray-500">KYC verification and AML monitoring for retail users.</p>
      </div>
      <BackendCapabilityNotice feature="Retail compliance status and AML alerts" />
      <Link
        href="/dashboard/retail/kyc"
        className="w-fit text-sm font-semibold text-[#961A1C] hover:underline"
      >
        Open the retail KYC review queue
      </Link>
    </div>
  );
}
