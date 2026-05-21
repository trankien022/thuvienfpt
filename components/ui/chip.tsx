'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type ChipProps = {
  active?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  count?: number;
  className?: string;
  type?: 'button' | 'submit';
};

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ active, icon, children, onClick, count, className, type = 'button' }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-3.5 h-9 text-[13px] font-medium transition-all duration-200 ease-std cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2',
          active
            ? 'bg-blue-600 text-white border-blue-600 shadow-btn-primary hover:bg-blue-700 hover:border-blue-700'
            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700',
          className,
        )}
      >
        {icon && <span className="flex-shrink-0" aria-hidden>{icon}</span>}
        <span>{children}</span>
        {typeof count === 'number' && (
          <span
            className={cn(
              'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold',
              active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
            )}
          >
            {count}
          </span>
        )}
      </button>
    );
  },
);
Chip.displayName = 'Chip';
