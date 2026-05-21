import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasIconLeft?: boolean;
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasIconLeft, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'flex h-11 w-full rounded-xl border-[1.5px] bg-white text-[14px] text-slate-900 transition-all duration-200 ease-std',
          'placeholder:text-slate-400',
          'focus:outline-none',
          'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
          error
            ? 'border-red-600 hover:border-red-700 focus:border-red-600 focus:shadow-[0_0_0_3px_rgba(220,38,38,0.1)]'
            : 'border-slate-200 hover:border-slate-300 focus:border-blue-600 focus:shadow-focus-blue',
          hasIconLeft ? 'pl-11 pr-4' : 'px-4',
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';
