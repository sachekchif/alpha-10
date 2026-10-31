import React from 'react';

interface AdminPageShellProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminPageShell({
  title,
  description,
  actions,
  children,
}: AdminPageShellProps) {
  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">{title}</h1>
          {description && <p className="admin-page__description">{description}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

interface AdminPanelProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminPanel({ title, description, actions, children }: AdminPanelProps) {
  return (
    <section className="admin-panel">
      <header className="admin-panel__header">
        <div>
          <h2 className="admin-panel__title">{title}</h2>
          {description && <p className="admin-page__description">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="admin-panel__body">{children}</div>
    </section>
  );
}

interface AdminMetricProps {
  label: string;
  value?: string | number;
  detail?: string;
  isLoading?: boolean;
  error?: string;
  onRetry?: () => void;
}

export function AdminMetric({
  label,
  value,
  detail,
  isLoading = false,
  error,
  onRetry,
}: AdminMetricProps) {
  return (
    <article className="admin-metric" aria-live="polite">
      <h2 className="admin-metric__label">{label}</h2>
      {error ? (
        <div className="admin-metric__detail text-red-700" role="alert">
          <p>{error}</p>
          {onRetry && (
            <button type="button" className="mt-2 font-semibold underline" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="admin-metric__value">
            {isLoading ? <span className="sr-only">Loading</span> : (value ?? '—')}
            {isLoading && <span className="inline-block h-7 w-20 animate-pulse rounded bg-gray-200 align-middle" aria-hidden="true" />}
          </p>
          {detail && <p className="admin-metric__detail">{detail}</p>}
        </>
      )}
    </article>
  );
}
