import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function InvestmentsLoansPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Investments &amp; Loans</h1>
        <p className="mt-1 text-sm text-gray-500">Manage investment accounts and credit facilities.</p>
      </div>
      <BackendCapabilityNotice feature="Investment accounts, loan applications, balances, and approval actions" />
    </div>
  );
}
