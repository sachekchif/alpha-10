import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function ProductsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Investment Products</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage retail investment offerings, rates, and availability.
        </p>
      </div>
      <BackendCapabilityNotice feature="Retail investment products, rates, investor counts, and assets under management" />
    </div>
  );
}
