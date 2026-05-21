import Link from 'next/link';
import { BookX } from 'lucide-react';
import { asc, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, categories } from '@/lib/db/schema';
import { BookCard } from '@/components/app/book-card';
import { BookFilters } from '@/components/app/book-filters';
import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';
import { searchBooks } from '@/lib/db/search';

const PAGE_SIZE = 12;

type SearchParams = { q?: string; category?: string; shelf?: string; status?: string; page?: string };

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? '';
  const categorySlug = sp.category ?? '';
  const shelf = sp.shelf?.trim() || null;
  const status = sp.status === 'available' || sp.status === 'unavailable' ? sp.status : null;
  const page = Math.max(1, Number(sp.page) || 1);

  const allCategories = await db.select().from(categories).orderBy(asc(categories.name));

  const shelfRows = await db
    .selectDistinct({ shelf: books.shelf })
    .from(books)
    .where(isNotNull(books.shelf))
    .orderBy(asc(books.shelf));
  const allShelves = shelfRows.map((r) => r.shelf).filter((s): s is string => Boolean(s));

  const { rows, total } = await searchBooks({
    q,
    categorySlug: categorySlug || null,
    shelf,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-h1 text-slate-900">Kho sách</h1>
          <p className="text-body text-slate-500 mt-1.5">
            Khám phá và mượn từ hàng trăm đầu sách của thư viện FPT.
          </p>
        </div>
        {canManageBooks(session?.user) && (
          <Button asChild variant="primary">
            <Link href="/admin/books/new">+ Thêm sách</Link>
          </Button>
        )}
      </div>

      <BookFilters categories={allCategories} shelves={allShelves} totalResults={Number(total)} />

      {rows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card">
          <EmptyState
            icon={<BookX className="w-7 h-7" strokeWidth={1.5} aria-hidden />}
            title="Không tìm thấy sách phù hợp"
            description="Thử thay đổi từ khoá hoặc xoá bộ lọc để xem thêm tài liệu khác trong kho."
            action={{ label: 'Xoá bộ lọc', href: '/books' }}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
            {rows.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
          <div className="mt-8">
            <Pagination currentPage={safePage} totalPages={totalPages} basePath="/books" />
          </div>
        </>
      )}
    </div>
  );
}
