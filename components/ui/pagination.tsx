'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Pagination({
  currentPage,
  totalPages,
  basePath = '',
}: {
  currentPage: number;
  totalPages: number;
  basePath?: string;
}) {
  const params = useSearchParams();

  if (totalPages <= 1) return null;

  function buildHref(page: number) {
    const next = new URLSearchParams(params.toString());
    if (page === 1) next.delete('page');
    else next.set('page', String(page));
    const qs = next.toString();
    return qs ? `${basePath}?${qs}` : basePath || '?';
  }

  const pages: (number | 'ellipsis')[] = [];
  const push = (n: number | 'ellipsis') => pages.push(n);
  const window = 1;
  push(1);
  if (currentPage - window > 2) push('ellipsis');
  for (let i = Math.max(2, currentPage - window); i <= Math.min(totalPages - 1, currentPage + window); i++) {
    push(i);
  }
  if (currentPage + window < totalPages - 1) push('ellipsis');
  if (totalPages > 1) push(totalPages);

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Phân trang">
      <PageBtn
        href={buildHref(Math.max(1, currentPage - 1))}
        disabled={currentPage <= 1}
        aria-label="Trang trước"
      >
        <ChevronLeft className="w-4 h-4" strokeWidth={2} />
      </PageBtn>
      {pages.map((p, i) =>
        p === 'ellipsis' ? (
          <span key={`e-${i}`} className="px-2 text-slate-400 text-[13px]">
            …
          </span>
        ) : (
          <PageBtn key={p} href={buildHref(p)} active={p === currentPage}>
            {p}
          </PageBtn>
        ),
      )}
      <PageBtn
        href={buildHref(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage >= totalPages}
        aria-label="Trang sau"
      >
        <ChevronRight className="w-4 h-4" strokeWidth={2} />
      </PageBtn>
    </nav>
  );
}

function PageBtn({
  href,
  active,
  disabled,
  children,
  ...rest
}: {
  href: string;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  'aria-label'?: string;
}) {
  const cls = cn(
    'inline-flex items-center justify-center min-w-[36px] h-9 px-3 rounded-md border text-[13px] font-medium transition-all duration-150',
    active
      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100 hover:border-slate-300 hover:text-blue-600',
    disabled && 'pointer-events-none opacity-50',
  );
  if (disabled || active) {
    return (
      <span className={cls} aria-current={active ? 'page' : undefined} {...rest}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}
