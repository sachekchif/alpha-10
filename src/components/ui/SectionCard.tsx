import React from 'react';

export function SectionCard({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-6 pt-5 pb-1 dark:border-gray-800">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-white">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-6">{children}</div>
    </section>
  );
}
