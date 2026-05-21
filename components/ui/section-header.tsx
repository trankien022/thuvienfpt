import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type SectionHeaderProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  level?: 'h2' | 'h3' | 'h4';
  className?: string;
};

export function SectionHeader({
  title,
  description,
  actions,
  href,
  hrefLabel = 'Xem tất cả',
  level = 'h3',
  className,
}: SectionHeaderProps) {
  const Heading = level;
  const titleClass =
    level === 'h2'
      ? 'text-h2 text-slate-900'
      : level === 'h3'
      ? 'text-h3 text-slate-900'
      : 'text-h4 text-slate-900';

  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <Heading className={titleClass}>{title}</Heading>
        {description && (
          <p className="text-body text-slate-500 mt-1.5">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {actions}
        {href && (
          <Link
            href={href}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:text-blue-700 transition-colors duration-200"
          >
            {hrefLabel}
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
