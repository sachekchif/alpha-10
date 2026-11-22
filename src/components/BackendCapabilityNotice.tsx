interface BackendCapabilityNoticeProps {
  feature: string;
}

export default function BackendCapabilityNotice({ feature }: BackendCapabilityNoticeProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200"
    >
      <p className="font-semibold">{feature} — coming soon</p>
      <p className="mt-1">
        This section isn&apos;t available yet. It will appear here automatically once it&apos;s ready.
      </p>
    </div>
  );
}
