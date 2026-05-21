import * as React from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse bg-slate-200 rounded-md', className)}
      aria-hidden
      {...props}
    />
  );
}

export function GridSkeleton({
  items = 8,
  className,
}: {
  items?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5',
        className,
      )}
    >
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-card"
        >
          <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          <Skeleton className="mt-3.5 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
          <Skeleton className="mt-3 h-6 w-24 rounded-md" />
          <Skeleton className="mt-3.5 h-8 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  columns = 4,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div
      className={cn('bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden', className)}
    >
      <div className="bg-slate-50 px-5 py-3 border-b border-slate-200">
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton key={i} className="h-4 flex-1" />
          ))}
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <li key={i} className="px-5 py-4 flex items-center gap-4">
            {Array.from({ length: columns }).map((_, j) => (
              <Skeleton key={j} className={cn('h-4 flex-1', j === 0 && 'h-5')} />
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ListSkeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <ul className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3">
          <Skeleton className="w-10 h-14 rounded-md flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-16 rounded-md" />
        </li>
      ))}
    </ul>
  );
}
