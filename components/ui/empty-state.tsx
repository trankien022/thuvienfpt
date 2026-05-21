import * as React from 'react';
import Link from 'next/link';
import { Button } from './button';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  className?: string;
};

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-10 px-6',
        className,
      )}
    >
      {icon && (
        <div
          className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4"
          aria-hidden
        >
          {icon}
        </div>
      )}
      <h3 className="text-h4 text-slate-900">{title}</h3>
      {description && (
        <p className="text-body text-slate-500 mt-2 max-w-md">{description}</p>
      )}
      {action && (
        <div className="mt-5">
          {action.href ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={action.href}>{action.label}</Link>
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function EmptyHint({
  message,
  cta,
  className,
}: {
  message: string;
  cta?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div className={cn('py-8 text-center', className)}>
      <p className="text-[13px] text-slate-500">{message}</p>
      {cta && (
        <Link
          href={cta.href}
          className="inline-block mt-2 text-[13px] font-semibold text-blue-600 hover:text-blue-700 transition-colors duration-200"
        >
          {cta.label}
        </Link>
      )}
    </div>
  );
}
