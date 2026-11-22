import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function VirtualAccountsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Virtual Accounts</h1>
        <p className="mt-1 text-sm text-gray-500">Manage corporate virtual accounts.</p>
      </div>
      <BackendCapabilityNotice feature="Corporate virtual-account directory, balances, and account creation" />
    </div>
  );
}
