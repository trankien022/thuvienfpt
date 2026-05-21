import * as React from 'react';
import Link from 'next/link';
import { type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Accent = 'info' | 'success' | 'warning' | 'error' | 'neutral';

const ACCENT_CLASS: Record<Accent, string> = {
  info: 'bg-blue-50 text-blue-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  error: 'bg-red-50 text-red-600',
  neutral: 'bg-slate-100 text-slate-600',
};

type StatTileProps = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  accent?: Accent;
  href?: string;
  trend?: {
    direction: 'up' | 'down' | 'neutral';
    value: string;
  };
  className?: string;
};

export function StatTile({
  label,
  value,
  icon: Icon,
  accent = 'info',
  href,
  trend,
  className,
}: StatTileProps) {
  const inner = (
    <div
      className={cn(
        'bg-white border border-slate-200 rounded-2xl shadow-card p-5 transition-all duration-[250ms] ease-std',
        href &&
          'hover:shadow-card-hover hover:border-blue-100 hover:-translate-y-0.5 cursor-pointer',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
            ACCENT_CLASS[accent],
          )}
          aria-hidden
        >
          <Icon className="w-5 h-5" strokeWidth={1.75} />
        </div>
        {trend && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
              trend.direction === 'up' && 'bg-emerald-50 text-emerald-600',
              trend.direction === 'down' && 'bg-red-50 text-red-600',
              trend.direction === 'neutral' && 'bg-slate-100 text-slate-600',
            )}
          >
            {trend.value}
          </span>
        )}
      </div>
      <div className="mt-3.5 text-[28px] font-bold text-slate-900 leading-none">
        {typeof value === 'number' ? value.toLocaleString('vi-VN') : value}
      </div>
      <div className="text-[13px] text-slate-500 font-medium mt-1.5">{label}</div>
    </div>
  );
  if (href) {
    return (
      <Link href={href} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-2xl">
        {inner}
      </Link>
    );
  }
  return inner;
}
