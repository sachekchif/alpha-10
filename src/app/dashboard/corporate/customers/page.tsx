import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function CorporateCustomersPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Corporate Customers</h1>
        <p className="mt-1 text-sm text-gray-500">Corporate onboarding and customer accounts.</p>
      </div>
      <BackendCapabilityNotice feature="Corporate customer directory, onboarding queue, and account summaries" />
    </div>
  );
}
