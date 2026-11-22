import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';
import { AdminPageShell } from './AdminPageShell';

interface OperationalOverviewProps {
  scope: 'general' | 'retail';
}

export default function OperationalOverview({ scope }: OperationalOverviewProps) {
  const isGeneral = scope === 'general';

  return (
    <AdminPageShell
      title={isGeneral ? 'Admin overview' : 'Retail operations'}
      description={
        isGeneral
          ? 'Platform-wide counts and operational workflows.'
          : 'Operational counts and workflows for retail administration.'
      }
    >
      <BackendCapabilityNotice
        feature={
          isGeneral
            ? 'Retail customer, KYC, and transaction dashboard metrics'
            : 'Retail customer, KYC, and transfer dashboard metrics'
        }
      />
    </AdminPageShell>
  );
}
