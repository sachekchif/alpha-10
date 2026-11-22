import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function CorporateCompliancePage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Corporate Compliance</h1>
        <p className="mt-1 text-sm text-gray-500">KYC verification and AML monitoring for corporate accounts.</p>
      </div>
      <BackendCapabilityNotice feature="Corporate KYC review and AML alerts" />
    </div>
  );
}
