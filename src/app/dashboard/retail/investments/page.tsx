import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function InvestmentManagementPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Retail Investments</h1>
        <p className="mt-1 text-sm text-gray-500">Retail investment accounts and portfolio activity.</p>
      </div>
      <BackendCapabilityNotice feature="Retail investment accounts, balances, transactions, performance metrics, and maturity schedules" />
    </div>
  );
}
