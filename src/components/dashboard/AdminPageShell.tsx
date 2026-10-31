import React from 'react';
import { Activity } from 'lucide-react';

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
  icon?: React.ReactNode;
  detail?: string;
  isLoading?: boolean;
  error?: string;
  onRetry?: () => void;
}

export function AdminMetric({
  label,
  value,
  icon,
  detail,
  isLoading = false,
  error,
  onRetry,
}: AdminMetricProps) {
  return (
    <article className="admin-metric" aria-live="polite">
      <span className="admin-metric__accent" aria-hidden="true" />
      <header className="admin-metric__header">
        <h2 className="admin-metric__label">{label}</h2>
        <span className="admin-metric__icon" aria-hidden="true">
          {icon ?? <Activity size={14} />}
        </span>
      </header>
      <p className="admin-metric__value">
        {isLoading ? (
          <>
            <span className="sr-only">Loading</span>
            <span className="admin-metric__skeleton" aria-hidden="true" />
          </>
        ) : (
          value ?? '—'
        )}
      </p>
      <div className={`admin-metric__detail${error ? ' admin-metric__detail--error' : ''}`}>
        <span>{error || detail || '\u00a0'}</span>
        {error && onRetry && (
          <button type="button" className="font-semibold underline" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    </article>
  );
}
