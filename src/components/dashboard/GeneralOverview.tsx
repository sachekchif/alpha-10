import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';
import { AdminPageShell } from './AdminPageShell';

export default function GeneralOverview() {
  return (
    <AdminPageShell
      title="Admin overview"
      description="Platform-wide operational totals and transaction analytics."
    >
      <BackendCapabilityNotice feature="Platform-wide dashboard analytics, customer totals, and transaction flow" />
    </AdminPageShell>
  );
}
