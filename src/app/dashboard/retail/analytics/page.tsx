import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function AnalyticsPage() {
  return (
    <div className="flex flex-col gap-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Business Intelligence</h1>
        <p className="mt-1 text-sm text-gray-500">
          Analytics and insights for retail banking operations.
        </p>
      </div>
      <BackendCapabilityNotice feature="Retail analytics, customer growth, KYC distribution, and revenue reports" />
    </div>
  );
}
