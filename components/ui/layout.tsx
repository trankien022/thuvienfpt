import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Z-index scale (project-wide):
 *  - z-30: sticky navbar
 *  - z-40: sidebar drawer / mobile overlay
 *  - z-50: dropdown / popover
 *  - z-[60]: modal / dialog
 *  - z-[70]: toast
 */

export function PageContainer({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function Section({
  className,
  spacing = 'md',
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { spacing?: 'sm' | 'md' | 'lg' }) {
  const spacingClass =
    spacing === 'sm' ? 'space-y-4' : spacing === 'lg' ? 'space-y-8' : 'space-y-6';
  return (
    <section className={cn(spacingClass, className)} {...props}>
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-h1 text-slate-900">{title}</h1>
        {description && (
          <p className="text-body text-slate-500 mt-1.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  );
}
