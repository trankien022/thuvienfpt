'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Search, X, BookOpenCheck, BookX as BookXIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Chip } from '@/components/ui/chip';
import { cn } from '@/lib/utils';

type Category = { id: string; name: string; slug: string };

export function BookFilters({
  categories,
  shelves,
  totalResults,
}: {
  categories: Category[];
  shelves: string[];
  totalResults: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const shelf = params.get('shelf') ?? '';
  const status = params.get('status') ?? '';

  const [draft, setDraft] = useState(q);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(q);
  }, [q]);

  function pushParams(next: URLSearchParams) {
    next.delete('page');
    startTransition(() => {
      router.replace(`/books?${next.toString()}`);
    });
  }

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    pushParams(next);
  }

  function debouncedSearch(value: string) {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set('q', value);
      else next.delete('q');
      pushParams(next);
    }, 250);
  }

  const hasFilters = q || category || shelf || status;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-5 mb-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-3">
        <div className="relative">
          <label htmlFor="books-search" className="sr-only">
            Tìm theo tên sách hoặc tác giả
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
            strokeWidth={1.75}
            aria-hidden
          />
          <Input
            id="books-search"
            type="search"
            placeholder="Tìm theo tên sách, tác giả..."
            value={draft}
            hasIconLeft
            onChange={(e) => {
              const v = e.currentTarget.value;
              setDraft(v);
              debouncedSearch(v);
            }}
          />
        </div>

        <FilterSelect
          value={category}
          onChange={(v) => update('category', v)}
          placeholder="Tất cả thể loại"
          ariaLabel="Lọc theo thể loại"
          options={categories.map((c) => ({ value: c.slug, label: c.name }))}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Chip
          active={status === ''}
          onClick={() => update('status', '')}
        >
          Tất cả
        </Chip>
        <Chip
          active={status === 'available'}
          icon={<BookOpenCheck className="w-3.5 h-3.5" strokeWidth={2} />}
          onClick={() => update('status', 'available')}
        >
          Còn sách
        </Chip>
        <Chip
          active={status === 'unavailable'}
          icon={<BookXIcon className="w-3.5 h-3.5" strokeWidth={2} />}
          onClick={() => update('status', 'unavailable')}
        >
          Hết sách
        </Chip>
      </div>

      {shelves.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider mr-1">Kệ:</span>
          <Chip active={shelf === ''} onClick={() => update('shelf', '')}>
            Tất cả
          </Chip>
          {shelves.map((s) => (
            <Chip
              key={s}
              active={shelf === s}
              onClick={() => update('shelf', shelf === s ? '' : s)}
            >
              {s}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-[13px]">
        <p className="text-slate-500">
          <span className="font-semibold text-slate-900">{totalResults}</span> kết quả
          {q && (
            <>
              {' '}cho{' '}
              <span className="font-semibold text-slate-900">&quot;{q}&quot;</span>
            </>
          )}
        </p>
        {hasFilters && (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md px-1"
            onClick={() => router.replace('/books')}
          >
            <X className="w-4 h-4" strokeWidth={2} aria-hidden />
            Xoá bộ lọc
          </button>
        )}
      </div>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={cn(
          'appearance-none w-full h-11 rounded-xl border-[1.5px] border-slate-200 bg-white pl-4 pr-9 text-[14px] text-slate-900 cursor-pointer',
          'transition-all duration-200 ease-std hover:border-slate-300',
          'focus:outline-none focus:border-blue-600 focus:shadow-focus-blue',
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
