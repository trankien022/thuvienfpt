import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-sm border font-semibold text-[12px] leading-[18px] px-2.5 py-1',
  {
    variants: {
      variant: {
        success: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        warning: 'bg-amber-50 text-amber-600 border-amber-200',
        error: 'bg-red-50 text-red-600 border-red-200',
        info: 'bg-blue-50 text-blue-600 border-blue-200',
        neutral: 'bg-slate-50 text-slate-700 border-slate-200',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
