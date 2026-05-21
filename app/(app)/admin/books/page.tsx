import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Plus, Edit, Search, BookX, CheckCircle2, XCircle } from 'lucide-react';
import { and, asc, desc, eq, like, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, categories } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

export default async function AdminBooksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  if (!canManageBooks(session?.user)) redirect('/dashboard');
  const sp = await searchParams;
  const q = sp.q?.trim() ?? '';

  const where = q ? or(like(books.title, `%${q}%`), like(books.author, `%${q}%`)) : undefined;

  const rows = await db
    .select({
      id: books.id,
      title: books.title,
      author: books.author,
      coverUrl: books.coverUrl,
      totalCopies: books.totalCopies,
      availableCopies: books.availableCopies,
      categoryName: categories.name,
    })
    .from(books)
    .leftJoin(categories, eq(books.categoryId, categories.id))
    .where(where ?? sql`1=1`)
    .orderBy(desc(books.createdAt));

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-h1 text-slate-900">Quản lý sách</h1>
          <p className="text-body text-slate-500 mt-1.5">
            Thêm mới, chỉnh sửa hoặc xoá sách khỏi kho.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/books/new">
            <Plus className="w-4 h-4" strokeWidth={2} />
            Thêm sách
          </Link>
        </Button>
      </div>

      <form className="bg-white border border-slate-200 rounded-2xl shadow-card p-5 mb-6" action="/admin/books" method="get">
        <div className="relative">
          <label htmlFor="admin-books-search" className="sr-only">Tìm sách</label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
            strokeWidth={1.75}
            aria-hidden
          />
          <Input
            id="admin-books-search"
            name="q"
            type="search"
            placeholder="Tìm theo tên sách hoặc tác giả..."
            defaultValue={q}
            hasIconLeft
          />
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card">
          <EmptyState
            icon={<BookX className="w-7 h-7" strokeWidth={1.5} aria-hidden />}
            title="Chưa có sách nào"
            description={q ? 'Không tìm thấy sách phù hợp với từ khoá của bạn.' : 'Bắt đầu bằng cách thêm cuốn sách đầu tiên vào kho.'}
            action={{ label: 'Thêm sách mới', href: '/admin/books/new' }}
          />
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <Th>Sách</Th>
                  <Th>Thể loại</Th>
                  <Th>Số bản</Th>
                  <Th>Trạng thái</Th>
                  <Th align="right" />
                </tr>
              </thead>
              <tbody>
                {rows.map((b, idx) => (
                  <tr
                    key={b.id}
                    className={cn(
                      'transition-colors duration-200 ease-std',
                      idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white',
                      'hover:bg-blue-50',
                    )}
                  >
                    <td className="px-5 py-3.5">
                      <Link href={`/books/${b.id}`} className="flex items-center gap-3 group">
                        <div className="w-10 h-14 rounded-md bg-gradient-to-br from-slate-100 to-slate-50 overflow-hidden flex-shrink-0">
                          {b.coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={b.coverUrl} alt={b.title} className="w-full h-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-slate-900 truncate group-hover:text-blue-600 max-w-[320px]">
                            {b.title}
                          </div>
                          <div className="text-[12px] text-slate-500 truncate">{b.author}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700">
                      {b.categoryName ?? <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700">
                      <span className="font-medium">{b.availableCopies}</span>
                      <span className="text-slate-400"> / {b.totalCopies}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {b.availableCopies > 0 ? (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3" strokeWidth={2.25} aria-hidden />
                          Sẵn sàng
                        </Badge>
                      ) : (
                        <Badge variant="error">
                          <XCircle className="w-3 h-3" strokeWidth={2.25} aria-hidden />
                          Hết sách
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="ghost" size="xs" asChild>
                        <Link href={`/admin/books/${b.id}/edit`}>
                          <Edit className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                          Sửa
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Th({ children, align = 'left' }: { children?: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'text-[12px] font-semibold text-slate-500 uppercase tracking-[0.04em] px-5 py-3.5',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  );
}
