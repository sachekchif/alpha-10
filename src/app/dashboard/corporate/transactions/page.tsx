import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function CorporateTransactionsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Corporate Transactions</h1>
        <p className="mt-1 text-sm text-gray-500">All transactions across corporate accounts.</p>
      </div>
      <BackendCapabilityNotice feature="Corporate transaction history, totals, and export" />
    </div>
  );
}
