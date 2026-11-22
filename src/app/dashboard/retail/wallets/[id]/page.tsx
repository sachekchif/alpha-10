import Link from 'next/link';
import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';

export default function WalletDetailsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <Link
          href="/dashboard/retail/wallets"
          className="mb-3 inline-block text-sm font-medium text-[#961A1C] hover:underline"
        >
          Back to wallets
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Wallet Details</h1>
      </div>
      <BackendCapabilityNotice feature="Wallet balances, transactions, compliance history, and administrative actions" />
    </div>
  );
}
