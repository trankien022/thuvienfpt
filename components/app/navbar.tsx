'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { BookMarked, Menu, Search } from 'lucide-react';
import { UserMenu } from './user-menu';
import { cn } from '@/lib/utils';
import type { Role } from '@/lib/db/schema';

export function Navbar({
  user,
  onMobileMenuToggle,
}: {
  user: { name: string; email: string; role: Role; avatarUrl?: string | null };
  onMobileMenuToggle?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (pathname === '/books') {
      setQuery(searchParams.get('q') ?? '');
    }
  }, [pathname, searchParams]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set('q', trimmed);
    const qs = params.toString();
    router.push(qs ? `/books?${qs}` : '/books');
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-16 border-b border-slate-200 transition-all duration-200 ease-std',
        scrolled ? 'bg-white/90 backdrop-blur-md shadow-card' : 'bg-white',
      )}
    >
      <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center gap-3 lg:gap-6">
        <div className="flex items-center gap-3 flex-shrink-0">
          {onMobileMenuToggle && (
            <button
              onClick={onMobileMenuToggle}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden />
            </button>
          )}
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-blue-600 transition-colors duration-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center" aria-hidden>
              <BookMarked className="w-4 h-4" strokeWidth={2} />
            </div>
            <span className="font-bold text-[18px] tracking-tight hidden sm:inline">Thư Viện FPT</span>
          </Link>
        </div>

        <form
          onSubmit={onSubmit}
          role="search"
          className="flex-1 max-w-xl hidden md:block"
        >
          <label htmlFor="navbar-search" className="sr-only">
            Tìm kiếm sách
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              strokeWidth={1.75}
              aria-hidden
            />
            <input
              id="navbar-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="Tìm sách, tác giả..."
              aria-label="Tìm kiếm sách"
              className="w-full h-10 rounded-xl border-[1.5px] border-slate-200 bg-slate-50 pl-10 pr-4 text-[14px] text-slate-900 transition-all duration-200 ease-std placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:outline-none focus:bg-white focus:border-blue-600 focus:shadow-focus-blue"
            />
          </div>
        </form>

        <div className="flex-1 md:hidden" aria-hidden />

        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/books"
            aria-label="Tìm kiếm sách"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Search className="w-5 h-5" strokeWidth={1.75} aria-hidden />
          </Link>
          <UserMenu name={user.name} email={user.email} role={user.role} avatarUrl={user.avatarUrl} />
        </div>
      </div>
    </header>
  );
}
