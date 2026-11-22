import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function ProductsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Products</h1>
        <p className="mt-1 text-sm text-gray-500">Manage financial product offerings.</p>
      </div>
      <BackendCapabilityNotice feature="Financial product catalog, rates, limits, and subscriber totals" />
    </div>
  );
}
