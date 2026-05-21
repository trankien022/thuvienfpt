import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Inbox, Calendar, AlertTriangle } from 'lucide-react';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { borrows, books, users, reservations } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canApproveBorrows, canRenewBorrow } from '@/lib/permissions';
import { runTick } from '@/lib/jobs/run-tick';
import { Badge } from '@/components/ui/badge';
import { EmptyState as EmptyStateUi } from '@/components/ui/empty-state';
import { BorrowAction } from '@/components/app/borrow-action';
import { ReservationTable } from '@/components/app/reservation-table';
import { RenewButton } from '@/components/app/renew-button';
import { formatDate, daysUntil, initials } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { BorrowStatus, ReservationStatus } from '@/lib/db/schema';
import { MAX_RENEWALS } from '@/lib/constants/borrow';

type SP = { tab?: string };

const MEMBER_TABS = [
  { id: 'active', label: 'Đang mượn', kind: 'borrow' as const, statuses: ['active', 'overdue'] as BorrowStatus[] },
  { id: 'pending', label: 'Chờ duyệt', kind: 'borrow' as const, statuses: ['pending'] as BorrowStatus[] },
  { id: 'reservations', label: 'Đặt giữ', kind: 'reservation' as const, statuses: ['waiting', 'pinned'] as ReservationStatus[] },
  { id: 'history', label: 'Lịch sử', kind: 'borrow' as const, statuses: ['returned', 'rejected'] as BorrowStatus[] },
];

const LIBRARIAN_TABS = [
  { id: 'pending', label: 'Chờ duyệt', kind: 'borrow' as const, statuses: ['pending'] as BorrowStatus[] },
  { id: 'active', label: 'Đang mượn', kind: 'borrow' as const, statuses: ['active'] as BorrowStatus[] },
  { id: 'overdue', label: 'Quá hạn', kind: 'borrow' as const, statuses: ['overdue'] as BorrowStatus[] },
  { id: 'reservations', label: 'Hàng đợi', kind: 'reservation' as const, statuses: ['waiting', 'pinned'] as ReservationStatus[] },
  { id: 'history', label: 'Đã hoàn tất', kind: 'borrow' as const, statuses: ['returned', 'rejected'] as BorrowStatus[] },
];

export default async function BorrowsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const sp = await searchParams;
  const isLibrarian = canApproveBorrows(session.user);
  const tabs = isLibrarian ? LIBRARIAN_TABS : MEMBER_TABS;
  const tabId = sp.tab && tabs.find((t) => t.id === sp.tab) ? sp.tab : tabs[0].id;
  const tab = tabs.find((t) => t.id === tabId)!;

  await runTick();

  // Compute counts for all tabs
  const counts: Record<string, number> = {};
  for (const t of tabs) {
    if (t.kind === 'borrow') {
      const conds = [inArray(borrows.status, t.statuses as BorrowStatus[])];
      if (!isLibrarian) conds.push(eq(borrows.userId, session.user.id));
      const [r] = await db.select({ c: sql<number>`count(*)` }).from(borrows).where(and(...conds));
      counts[t.id] = Number(r.c);
    } else {
      const conds = [inArray(reservations.status, t.statuses as ReservationStatus[])];
      if (!isLibrarian) conds.push(eq(reservations.userId, session.user.id));
      const [r] = await db.select({ c: sql<number>`count(*)` }).from(reservations).where(and(...conds));
      counts[t.id] = Number(r.c);
    }
  }

  let borrowRows: BorrowRowData[] = [];
  let reservationRows: ReservationRowData[] = [];
  const waitingByBook = new Map<string, number>();

  if (tab.kind === 'borrow') {
    const conds = [inArray(borrows.status, tab.statuses as BorrowStatus[])];
    if (!isLibrarian) conds.push(eq(borrows.userId, session.user.id));

    borrowRows = await db
      .select({
        borrow: borrows,
        book: { id: books.id, title: books.title, author: books.author, coverUrl: books.coverUrl },
        member: { id: users.id, name: users.name, email: users.email },
      })
      .from(borrows)
      .innerJoin(books, eq(borrows.bookId, books.id))
      .innerJoin(users, eq(borrows.userId, users.id))
      .where(and(...conds))
      .orderBy(desc(borrows.requestedAt))
      .limit(100);

    // Single grouped query: count waiting reservations for the books on screen
    const bookIds = Array.from(new Set(borrowRows.map((r) => r.book.id)));
    if (bookIds.length > 0) {
      const counts = await db
        .select({
          bookId: reservations.bookId,
          c: sql<number>`count(*)`,
        })
        .from(reservations)
        .where(and(inArray(reservations.bookId, bookIds), eq(reservations.status, 'waiting')))
        .groupBy(reservations.bookId);
      for (const row of counts) waitingByBook.set(row.bookId, Number(row.c));
    }
  } else {
    const conds = [inArray(reservations.status, tab.statuses as ReservationStatus[])];
    if (!isLibrarian) conds.push(eq(reservations.userId, session.user.id));

    const rows = await db
      .select({
        reservationId: reservations.id,
        status: reservations.status,
        position: reservations.position,
        pinnedAt: reservations.pinnedAt,
        expiresAt: reservations.expiresAt,
        createdAt: reservations.createdAt,
        bookId: books.id,
        bookTitle: books.title,
        bookAuthor: books.author,
        bookCover: books.coverUrl,
        memberId: users.id,
        memberName: users.name,
        memberEmail: users.email,
      })
      .from(reservations)
      .innerJoin(books, eq(reservations.bookId, books.id))
      .innerJoin(users, eq(reservations.userId, users.id))
      .where(and(...conds))
      .orderBy(asc(reservations.bookId), asc(reservations.position), asc(reservations.createdAt))
      .limit(200);

    reservationRows = rows.map((r) => ({
      reservationId: r.reservationId,
      status: r.status,
      position: r.position,
      pinnedAt: r.pinnedAt ? r.pinnedAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      bookId: r.bookId,
      bookTitle: r.bookTitle,
      bookAuthor: r.bookAuthor,
      bookCover: r.bookCover,
      memberId: r.memberId,
      memberName: r.memberName,
      memberEmail: r.memberEmail,
    }));
  }

  const isEmpty = tab.kind === 'borrow' ? borrowRows.length === 0 : reservationRows.length === 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-h1 text-slate-900">{isLibrarian ? 'Quản lý mượn sách' : 'Sách của tôi'}</h1>
        <p className="text-body text-slate-500 mt-1.5">
          {isLibrarian
            ? 'Duyệt yêu cầu, theo dõi mượn trả và quản lý hàng đợi đặt giữ.'
            : 'Theo dõi sách bạn đang mượn, đặt giữ và lịch sử mượn trả.'}
        </p>
      </div>

      <div className="border-b border-slate-200 mb-5">
        <div className="flex gap-0 overflow-x-auto scrollbar-thin -mb-px">
          {tabs.map((t) => {
            const active = t.id === tabId;
            return (
              <Link
                key={t.id}
                href={`/borrows?tab=${t.id}`}
                className={cn(
                  'inline-flex items-center gap-2 px-5 py-3 text-[14px] font-medium border-b-2 transition-colors duration-200 whitespace-nowrap',
                  active
                    ? 'text-blue-600 border-blue-600 font-semibold'
                    : 'text-slate-500 border-transparent hover:text-slate-700',
                )}
              >
                {t.label}
                {counts[t.id] > 0 && (
                  <span
                    className={cn(
                      'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-caption font-semibold',
                      active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {counts[t.id]}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {isEmpty ? (
        <EmptyTab kind={tab.kind} />
      ) : tab.kind === 'borrow' ? (
        <BorrowTable
          rows={borrowRows}
          isLibrarian={isLibrarian}
          currentUserId={session.user.id}
          waitingByBook={waitingByBook}
        />
      ) : (
        <ReservationTable rows={reservationRows} isLibrarian={isLibrarian} currentUserId={session.user.id} />
      )}
    </div>
  );
}

type BorrowRowData = {
  borrow: typeof borrows.$inferSelect;
  book: { id: string; title: string; author: string; coverUrl: string | null };
  member: { id: string; name: string; email: string };
};

type ReservationRowData = {
  reservationId: string;
  status: ReservationStatus;
  position: number;
  pinnedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover: string | null;
  memberId: string;
  memberName: string;
  memberEmail: string;
};

function BorrowTable({
  rows,
  isLibrarian,
  currentUserId,
  waitingByBook,
}: {
  rows: BorrowRowData[];
  isLibrarian: boolean;
  currentUserId: string;
  waitingByBook: Map<string, number>;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <Th>Sách</Th>
              {isLibrarian && <Th>Người mượn</Th>}
              <Th>Ngày mượn</Th>
              <Th>Hạn trả</Th>
              <Th>Trạng thái</Th>
              <Th align="right">Hành động</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <BorrowRow
                key={row.borrow.id}
                row={row}
                isLibrarian={isLibrarian}
                isOwner={row.member.id === currentUserId}
                waitingForBook={waitingByBook.get(row.book.id) ?? 0}
                striped={idx % 2 === 1}
              />
            ))}
          </tbody>
        </table>
      </div>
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

function BorrowRow({
  row,
  isLibrarian,
  isOwner,
  waitingForBook,
  striped,
}: {
  row: BorrowRowData;
  isLibrarian: boolean;
  isOwner: boolean;
  waitingForBook: number;
  striped?: boolean;
}) {
  const { borrow, book, member } = row;
  const due = borrow.dueAt;
  const daysLeft = due ? daysUntil(due) : null;
  const renewEligibility = canRenewBorrow(borrow, waitingForBook > 0);

  return (
    <tr
      className={cn(
        'transition-colors duration-200 ease-std',
        striped ? 'bg-slate-50/50' : 'bg-white',
        'hover:bg-blue-50',
      )}
    >
      <td className="px-5 py-3.5">
        <Link href={`/books/${book.id}`} className="flex items-center gap-3 group">
          <div className="w-10 h-14 rounded-md bg-slate-100 overflow-hidden flex-shrink-0 relative">
            {book.coverUrl ? (
              <Image
                src={book.coverUrl}
                alt=""
                width={40}
                height={56}
                sizes="40px"
                className="w-full h-full object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="font-medium text-[14px] text-slate-900 truncate group-hover:text-blue-600 max-w-[280px]">
              {book.title}
            </div>
            <div className="text-[12px] text-slate-500 truncate">{book.author}</div>
          </div>
        </Link>
      </td>

      {isLibrarian && (
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-[12px]">
              {initials(member.name)}
            </div>
            <div>
              <div className="text-[13px] font-medium text-slate-900">{member.name}</div>
              <div className="text-[12px] text-slate-500">{member.email}</div>
            </div>
          </div>
        </td>
      )}

      <td className="px-5 py-3.5 text-[13px] text-slate-700">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
          {formatDate(borrow.approvedAt ?? borrow.requestedAt)}
        </div>
      </td>

      <td className="px-5 py-3.5 text-[13px] text-slate-700">
        {due ? (
          <div className="flex flex-col">
            <span>{formatDate(due)}</span>
            {daysLeft !== null && borrow.status === 'active' && (
              <span
                className={cn(
                  'text-[11px] mt-0.5',
                  daysLeft < 0 ? 'text-red-600 font-medium' : daysLeft <= 3 ? 'text-amber-600 font-medium' : 'text-slate-500',
                )}
              >
                {daysLeft < 0 ? `Quá hạn ${Math.abs(daysLeft)} ngày` : daysLeft === 0 ? 'Đến hạn hôm nay' : `Còn ${daysLeft} ngày`}
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>

      <td className="px-5 py-3.5">
        <BorrowStatusBadge status={borrow.status} />
      </td>

      <td className="px-5 py-3.5 text-right">
        <div className="inline-flex items-center gap-2">
          {isLibrarian && borrow.status === 'pending' && (
            <>
              <BorrowAction borrowId={borrow.id} action="approve" />
              <BorrowAction borrowId={borrow.id} action="reject" />
            </>
          )}
          {isLibrarian && (borrow.status === 'active' || borrow.status === 'overdue') && (
            <BorrowAction borrowId={borrow.id} action="return" />
          )}
          {!isLibrarian && borrow.status === 'pending' && (
            <BorrowAction borrowId={borrow.id} action="cancel" />
          )}
          {isOwner && borrow.status === 'active' && (
            <RenewButton
              borrowId={borrow.id}
              eligibility={renewEligibility}
              renewalCount={borrow.renewalCount}
              maxRenewals={MAX_RENEWALS}
            />
          )}
        </div>
      </td>
    </tr>
  );
}

function BorrowStatusBadge({ status }: { status: BorrowStatus }) {
  switch (status) {
    case 'pending':
      return <Badge variant="info">Chờ duyệt</Badge>;
    case 'active':
      return <Badge variant="warning">Đang mượn</Badge>;
    case 'returned':
      return <Badge variant="success">Đã trả</Badge>;
    case 'overdue':
      return (
        <Badge variant="error">
          <AlertTriangle className="w-3 h-3" strokeWidth={2} />
          Quá hạn
        </Badge>
      );
    case 'rejected':
      return <Badge variant="neutral">Từ chối</Badge>;
  }
}

function EmptyTab({ kind }: { kind: 'borrow' | 'reservation' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card">
      <EmptyStateUi
        icon={<Inbox className="w-7 h-7" strokeWidth={1.5} aria-hidden />}
        title="Chưa có dữ liệu"
        description={
          kind === 'reservation'
            ? 'Khi có ai đặt giữ chỗ hoặc bạn đặt giữ một cuốn đang hết, danh sách sẽ xuất hiện ở đây.'
            : 'Khi có yêu cầu mượn hoặc giao dịch trả sách, chúng sẽ xuất hiện ở đây.'
        }
        action={{ label: 'Khám phá kho sách', href: '/books' }}
      />
    </div>
  );
}
