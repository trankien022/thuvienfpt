import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 ease-std focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:pointer-events-none cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-blue-600 text-white shadow-btn-primary hover:bg-blue-700 hover:shadow-btn-primary-hover active:bg-blue-800 active:shadow-none disabled:bg-blue-300',
        secondary:
          'bg-white text-blue-600 border-[1.5px] border-blue-600 hover:bg-blue-50 hover:border-blue-700 active:bg-blue-100 disabled:border-blue-300 disabled:text-blue-300',
        ghost:
          'bg-transparent text-slate-700 font-medium hover:bg-slate-100 hover:text-blue-600 active:bg-slate-200',
        danger:
          'bg-red-600 text-white shadow-btn-danger hover:bg-red-700 hover:shadow-btn-danger-hover',
        outline:
          'bg-white text-slate-700 border-[1.5px] border-slate-200 hover:border-slate-300 hover:text-slate-900 active:bg-slate-50',
      },
      size: {
        md: 'h-11 px-5 text-[14px] rounded-lg',
        sm: 'h-10 px-4 text-[14px] rounded-lg',
        xs: 'h-8 px-3.5 text-[13px] rounded-md',
        lg: 'h-12 px-6 text-[15px] rounded-lg',
        icon: 'h-11 w-11 rounded-lg',
        'icon-sm': 'h-9 w-9 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
