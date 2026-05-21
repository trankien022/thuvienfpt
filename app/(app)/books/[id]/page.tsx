import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Calendar, Hash, ArrowLeft, Users, CheckCircle2, XCircle } from 'lucide-react';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, borrows, categories, reservations } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BorrowButton } from '@/components/app/borrow-button';
import { ReservationButton } from '@/components/app/reservation-button';
import { ReservationStatusCard } from '@/components/app/reservation-status-card';
import { BookCoverFallback } from '@/components/app/book-cover-fallback';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  const [row] = await db
    .select({
      book: books,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(books)
    .leftJoin(categories, eq(books.categoryId, categories.id))
    .where(eq(books.id, id))
    .limit(1);

  if (!row) notFound();
  const { book, categoryName } = row;

  let hasOpenRequest = false;
  let myReservation: {
    id: string;
    status: 'waiting' | 'pinned';
    position: number;
    expiresAt: string | null;
  } | null = null;
  let waitingCount = 0;

  if (session?.user) {
    const existing = await db
      .select({ id: borrows.id })
      .from(borrows)
      .where(
        and(
          eq(borrows.userId, session.user.id),
          eq(borrows.bookId, book.id),
          inArray(borrows.status, ['pending', 'active', 'overdue']),
        ),
      )
      .limit(1);
    hasOpenRequest = existing.length > 0;

    const [active] = await db
      .select()
      .from(reservations)
      .where(
        and(
          eq(reservations.userId, session.user.id),
          eq(reservations.bookId, book.id),
          inArray(reservations.status, ['waiting', 'pinned']),
        ),
      )
      .limit(1);
    if (active && (active.status === 'waiting' || active.status === 'pinned')) {
      myReservation = {
        id: active.id,
        status: active.status,
        position: active.position,
        expiresAt: active.expiresAt ? active.expiresAt.toISOString() : null,
      };
    }
  }

  const [{ qCount }] = await db
    .select({ qCount: sql<number>`count(*)` })
    .from(reservations)
    .where(and(eq(reservations.bookId, book.id), inArray(reservations.status, ['waiting', 'pinned'])));
  waitingCount = Number(qCount);

  const [{ pinnedCount }] = await db
    .select({ pinnedCount: sql<number>`count(*)` })
    .from(reservations)
    .where(and(eq(reservations.bookId, book.id), eq(reservations.status, 'pinned')));
  const heldForReservation = Number(pinnedCount);

  const available = book.availableCopies > 0;

  return (
    <div>
      <Link
        href="/books"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-blue-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        Quay lại kho sách
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8">
        <div className="lg:sticky lg:top-24 lg:self-start bg-white border border-slate-200 rounded-2xl shadow-card p-5">
          <div className="aspect-[3/4] rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 overflow-hidden relative">
            {book.coverUrl ? (
              <Image
                src={book.coverUrl}
                alt={book.title}
                fill
                priority
                sizes="(min-width: 1024px) 300px, 100vw"
                className="object-cover"
              />
            ) : (
              <BookCoverFallback title={book.title} author={book.author} size="hero" />
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div>
            {categoryName && <Badge variant="info" className="mb-3">{categoryName}</Badge>}
            <h1 className="text-h1 text-slate-900">{book.title}</h1>
            <p className="text-body-lg text-slate-500 mt-2">bởi <span className="text-slate-700 font-medium">{book.author}</span></p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {available ? (
              <Badge variant="success">
                <CheckCircle2 className="w-3 h-3" strokeWidth={2.25} aria-hidden />
                Còn {book.availableCopies}/{book.totalCopies} bản
              </Badge>
            ) : (
              <Badge variant="error">
                <XCircle className="w-3 h-3" strokeWidth={2.25} aria-hidden />
                Hết sách
              </Badge>
            )}
            {book.shelf && (
              <Badge variant="info">Kệ {book.shelf}</Badge>
            )}
            {waitingCount > 0 && (
              <Badge variant="info">
                <Users className="w-3 h-3" strokeWidth={2} aria-hidden />
                {waitingCount} đang đặt giữ
              </Badge>
            )}
            {heldForReservation > 0 && (
              <Badge variant="warning" title={`${heldForReservation} bản đang được giữ chờ độc giả đến lượt nhận`}>
                <Users className="w-3 h-3" strokeWidth={2} aria-hidden />
                {heldForReservation} bản đang giữ cho người đặt trước
              </Badge>
            )}
            {book.publishedYear && (
              <Badge variant="neutral">
                <Calendar className="w-3 h-3" strokeWidth={2} aria-hidden />
                {book.publishedYear}
              </Badge>
            )}
            {book.publisher && (
              <Badge variant="neutral">{book.publisher}</Badge>
            )}
            {book.code && (
              <Badge variant="neutral">
                <Hash className="w-3 h-3" strokeWidth={2} aria-hidden />
                Mã: {book.code}
              </Badge>
            )}
            {book.isbn && (
              <Badge variant="neutral">
                <Hash className="w-3 h-3" strokeWidth={2} aria-hidden />
                ISBN {book.isbn}
              </Badge>
            )}
          </div>

          {myReservation && <ReservationStatusCard reservation={myReservation} />}

          <div className="flex flex-wrap gap-3 pt-2">
            {available || hasOpenRequest ? (
              <BorrowButton
                bookId={book.id}
                available={available}
                hasOpenRequest={hasOpenRequest}
                className="min-w-[160px]"
              />
            ) : myReservation ? null : (
              <ReservationButton bookId={book.id} className="min-w-[160px]" />
            )}
            <Button variant="secondary" asChild>
              <Link href="/borrows">Sách của tôi</Link>
            </Button>
            {canManageBooks(session?.user) && (
              <Button variant="ghost" asChild>
                <Link href={`/admin/books/${book.id}/edit`}>Chỉnh sửa</Link>
              </Button>
            )}
          </div>

          {!available && hasOpenRequest && !myReservation && (
            <p className="text-[13px] text-slate-500">
              Bạn đang có yêu cầu mượn cho cuốn này. Vào{' '}
              <Link href="/borrows" className="text-blue-600 hover:underline font-medium">
                Sách của tôi
              </Link>{' '}
              để hủy yêu cầu nếu muốn chuyển sang đặt giữ chỗ.
            </p>
          )}

          {book.description && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-6">
              <h2 className="text-h4 text-slate-900 mb-3">Mô tả</h2>
              <p className="text-body text-slate-700 whitespace-pre-line leading-relaxed">
                {book.description}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Stat label="Tổng số bản" value={book.totalCopies} />
            <Stat label="Còn sẵn" value={book.availableCopies} accent={available ? 'success' : 'error'} />
            <Stat label="Đang được mượn" value={book.totalCopies - book.availableCopies} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'success' | 'error';
}) {
  const color = accent === 'success' ? 'text-emerald-600' : accent === 'error' ? 'text-red-600' : 'text-slate-900';
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-4">
      <div className={`text-[24px] font-bold leading-none ${color}`}>{value}</div>
      <div className="text-[13px] text-slate-500 font-medium mt-1.5">{label}</div>
    </div>
  );
}
