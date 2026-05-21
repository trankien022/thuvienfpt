import { Library, BookOpen, AlertTriangle, Users, ArrowRight, Clock, Bookmark } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { and, asc, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { activities, books, borrows, reservations, users } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canApproveBorrows, canRenewBorrow } from '@/lib/permissions';
import { runTick } from '@/lib/jobs/run-tick';
import { Badge } from '@/components/ui/badge';
import { BookCard } from '@/components/app/book-card';
import { RenewButton } from '@/components/app/renew-button';
import { formatDate, daysUntil, relativeTime, initials, cn } from '@/lib/utils';
import { MAX_RENEWALS } from '@/lib/constants/borrow';

const ACTION_LABEL: Record<string, string> = {
  'book.created': 'đã thêm sách mới',
  'borrow.requested': 'đã yêu cầu mượn',
  'borrow.approved': 'đã duyệt mượn',
  'borrow.rejected': 'đã từ chối yêu cầu',
  'borrow.returned': 'đã ghi nhận trả',
  'borrow.renewed': 'đã gia hạn',
  'borrow.cancelled': 'đã huỷ yêu cầu',
  'reservation.created': 'đã đặt giữ',
  'reservation.cancelled': 'đã huỷ đặt giữ',
  'reservation.cancelled_by_librarian': 'đã huỷ đặt giữ của thành viên',
  'reservation.fulfilled': 'đã nhận sách đặt giữ',
  'member.joined': 'đã tham gia thư viện',
  'member.role_changed': 'đã đổi vai trò',
  'member.disabled': 'đã vô hiệu hoá thành viên',
  'member.enabled': 'đã kích hoạt lại thành viên',
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');
  const isLibrarian = canApproveBorrows(session.user);

  await runTick();

  if (isLibrarian) {
    return <LibrarianDashboard userId={session.user.id} userName={session.user.name ?? ''} />;
  }
  return <MemberDashboard userId={session.user.id} userName={session.user.name ?? ''} />;
}

async function LibrarianDashboard({ userId, userName }: { userId: string; userName: string }) {
  const [[totalBooks], [activeBorrows], [overdue], [members], [activeReservations]] = await Promise.all([
    db.select({ c: sql<number>`coalesce(sum(${books.totalCopies}),0)` }).from(books),
    db.select({ c: sql<number>`count(*)` }).from(borrows).where(eq(borrows.status, 'active')),
    db.select({ c: sql<number>`count(*)` }).from(borrows).where(eq(borrows.status, 'overdue')),
    db.select({ c: sql<number>`count(*)` }).from(users),
    db.select({ c: sql<number>`count(*)` }).from(reservations).where(inArray(reservations.status, ['waiting', 'pinned'])),
  ]);

  const recentActivities = await db
    .select({
      id: activities.id,
      action: activities.action,
      metadata: activities.metadata,
      createdAt: activities.createdAt,
      actorName: users.name,
    })
    .from(activities)
    .leftJoin(users, eq(activities.actorId, users.id))
    .orderBy(desc(activities.createdAt))
    .limit(8);

  const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const dueSoon = await db
    .select({
      borrowId: borrows.id,
      dueAt: borrows.dueAt,
      status: borrows.status,
      title: books.title,
      bookId: books.id,
      memberName: users.name,
    })
    .from(borrows)
    .innerJoin(books, eq(borrows.bookId, books.id))
    .innerJoin(users, eq(borrows.userId, users.id))
    .where(and(inArray(borrows.status, ['active', 'overdue']), lt(borrows.dueAt, soon)))
    .orderBy(asc(borrows.dueAt))
    .limit(6);

  const pendingRequests = await db
    .select({ c: sql<number>`count(*)` })
    .from(borrows)
    .where(eq(borrows.status, 'pending'));

  return (
    <div className="space-y-6">
      <Greeting name={userName} subtitle="Đây là tổng quan hoạt động thư viện hôm nay." />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          icon={Library}
          label="Tổng số bản sách"
          value={Number(totalBooks.c)}
          href="/books"
        />
        <StatCard
          icon={BookOpen}
          label="Đang được mượn"
          value={Number(activeBorrows.c)}
          accent="warning"
          href="/borrows?tab=active"
        />
        <StatCard
          icon={AlertTriangle}
          label="Quá hạn"
          value={Number(overdue.c)}
          accent="error"
          href="/borrows?tab=overdue"
        />
        <StatCard
          icon={Bookmark}
          label="Đặt giữ"
          value={Number(activeReservations.c)}
          accent="info"
          href="/borrows?tab=reservations"
        />
        <StatCard
          icon={Users}
          label="Tổng thành viên"
          value={Number(members.c)}
          accent="success"
          href="/members"
        />
      </div>

      {Number(pendingRequests[0].c) > 0 && (
        <Link
          href="/borrows?tab=pending"
          className="block bg-blue-600 text-white rounded-2xl p-5 shadow-btn-primary hover:shadow-btn-primary-hover transition-all duration-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-[15px]">
                Có {Number(pendingRequests[0].c)} yêu cầu mượn đang chờ duyệt
              </div>
              <div className="text-blue-100 text-[13px] mt-0.5">
                Xem và xử lý ngay để bạn đọc nhận sách kịp thời.
              </div>
            </div>
            <ArrowRight className="w-5 h-5" strokeWidth={2} />
          </div>
        </Link>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
        <Card title="Sắp đến hạn / Quá hạn" href="/borrows?tab=overdue">
          {dueSoon.length === 0 ? (
            <EmptyHint message="Tuyệt vời! Không có sách nào sắp đến hạn." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {dueSoon.map((d) => {
                const days = d.dueAt ? daysUntil(d.dueAt) : null;
                return (
                  <li key={d.borrowId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div
                      className={cn(
                        'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                        d.status === 'overdue' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600',
                      )}
                    >
                      <Clock className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/books/${d.bookId}`}
                        className="block text-[14px] font-medium text-slate-900 truncate hover:text-blue-600"
                      >
                        {d.title}
                      </Link>
                      <div className="text-[12px] text-slate-500 truncate">
                        {d.memberName} · hạn {d.dueAt ? formatDate(d.dueAt) : '—'}
                      </div>
                    </div>
                    {days !== null && (
                      d.status === 'overdue' ? (
                        <Badge variant="error">Quá {Math.abs(days)} ngày</Badge>
                      ) : days <= 0 ? (
                        <Badge variant="warning">Hôm nay</Badge>
                      ) : (
                        <Badge variant="warning">{days} ngày</Badge>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Hoạt động gần đây">
          {recentActivities.length === 0 ? (
            <EmptyHint message="Chưa có hoạt động nào." />
          ) : (
            <ul className="space-y-3">
              {recentActivities.map((a) => {
                const meta = parseMeta(a.metadata);
                return (
                  <li key={a.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
                      {initials(a.actorName ?? 'HT')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-slate-700 leading-snug">
                        <span className="font-semibold text-slate-900">{a.actorName ?? 'Hệ thống'}</span>{' '}
                        {ACTION_LABEL[a.action] ?? a.action}
                        {meta.title && (
                          <span className="text-slate-900 font-medium"> "{meta.title}"</span>
                        )}
                        {meta.member && (
                          <span className="text-slate-900 font-medium"> {meta.member}</span>
                        )}
                        {meta.name && a.action === 'member.joined' && (
                          <span className="text-slate-900 font-medium"> {meta.name}</span>
                        )}
                      </p>
                      <p className="text-caption text-slate-500 mt-0.5">{relativeTime(a.createdAt)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

async function MemberDashboard({ userId, userName }: { userId: string; userName: string }) {
  const myBorrows = await db
    .select({
      borrowId: borrows.id,
      status: borrows.status,
      dueAt: borrows.dueAt,
      renewalCount: borrows.renewalCount,
      bookId: books.id,
      title: books.title,
      author: books.author,
      coverUrl: books.coverUrl,
    })
    .from(borrows)
    .innerJoin(books, eq(borrows.bookId, books.id))
    .where(and(eq(borrows.userId, userId), inArray(borrows.status, ['active', 'overdue', 'pending'])))
    .orderBy(asc(borrows.dueAt));

  const myReservations = await db
    .select({
      id: reservations.id,
      status: reservations.status,
      position: reservations.position,
      expiresAt: reservations.expiresAt,
      bookId: books.id,
      title: books.title,
      coverUrl: books.coverUrl,
    })
    .from(reservations)
    .innerJoin(books, eq(reservations.bookId, books.id))
    .where(and(eq(reservations.userId, userId), inArray(reservations.status, ['waiting', 'pinned'])))
    .orderBy(asc(reservations.createdAt));

  const waitingByBook = new Map<string, number>();
  const myBorrowBookIds = Array.from(new Set(myBorrows.map((b) => b.bookId)));
  if (myBorrowBookIds.length > 0) {
    const counts = await db
      .select({ bookId: reservations.bookId, c: sql<number>`count(*)` })
      .from(reservations)
      .where(and(inArray(reservations.bookId, myBorrowBookIds), eq(reservations.status, 'waiting')))
      .groupBy(reservations.bookId);
    for (const r of counts) waitingByBook.set(r.bookId, Number(r.c));
  }

  const [totalReturned] = await db
    .select({ c: sql<number>`count(*)` })
    .from(borrows)
    .where(and(eq(borrows.userId, userId), eq(borrows.status, 'returned')));

  const recommended = await db
    .select({
      id: books.id,
      title: books.title,
      author: books.author,
      coverUrl: books.coverUrl,
      shelf: books.shelf,
      totalCopies: books.totalCopies,
      availableCopies: books.availableCopies,
    })
    .from(books)
    .where(gte(books.availableCopies, 1))
    .orderBy(sql`random()`)
    .limit(4);

  const recentActivities = await db
    .select({
      id: activities.id,
      action: activities.action,
      metadata: activities.metadata,
      createdAt: activities.createdAt,
      actorName: users.name,
    })
    .from(activities)
    .leftJoin(users, eq(activities.actorId, users.id))
    .where(eq(activities.actorId, userId))
    .orderBy(desc(activities.createdAt))
    .limit(8);

  return (
    <div className="space-y-6">
      <Greeting name={userName} subtitle="Sẵn sàng khám phá thêm tri thức mới hôm nay?" />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          icon={BookOpen}
          label="Đang mượn"
          value={myBorrows.filter((b) => b.status === 'active').length}
          accent="warning"
          href="/borrows?tab=active"
        />
        <StatCard
          icon={Clock}
          label="Chờ duyệt"
          value={myBorrows.filter((b) => b.status === 'pending').length}
          accent="info"
          href="/borrows?tab=pending"
        />
        <StatCard
          icon={Bookmark}
          label="Đặt giữ"
          value={myReservations.length}
          accent="info"
          href="/borrows?tab=reservations"
        />
        <StatCard
          icon={AlertTriangle}
          label="Quá hạn"
          value={myBorrows.filter((b) => b.status === 'overdue').length}
          accent="error"
          href="/borrows?tab=active"
        />
        <StatCard
          icon={Library}
          label="Đã đọc"
          value={Number(totalReturned.c)}
          accent="success"
          href="/borrows?tab=history"
        />
      </div>

      <Card title="Sách bạn đang mượn" href="/borrows">
        {myBorrows.length === 0 ? (
          <EmptyHint
            message="Bạn chưa mượn cuốn nào."
            cta={{ label: 'Tìm sách hay →', href: '/books' }}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {myBorrows.slice(0, 5).map((b) => {
              const days = b.dueAt ? daysUntil(b.dueAt) : null;
              const eligibility = b.status === 'active'
                ? canRenewBorrow(
                    { status: b.status, dueAt: b.dueAt, renewalCount: b.renewalCount },
                    (waitingByBook.get(b.bookId) ?? 0) > 0,
                  )
                : null;
              return (
                <li key={b.borrowId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={`/books/${b.bookId}`} className="flex items-center gap-3 group flex-1 min-w-0">
                    <div className="w-10 h-14 rounded-md bg-slate-100 overflow-hidden flex-shrink-0 relative">
                      {b.coverUrl ? (
                        <Image
                          src={b.coverUrl}
                          alt=""
                          width={40}
                          height={56}
                          sizes="40px"
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[14px] text-slate-900 truncate group-hover:text-blue-600">
                        {b.title}
                      </div>
                      <div className="text-[12px] text-slate-500 truncate">
                        {b.author}
                        {b.dueAt && b.status !== 'pending' && (
                          <> · hạn {formatDate(b.dueAt)}</>
                        )}
                      </div>
                    </div>
                  </Link>
                  {b.status === 'pending' && <Badge variant="info">Chờ duyệt</Badge>}
                  {b.status === 'active' && days !== null && (
                    days <= 0 ? <Badge variant="error">Quá hạn</Badge> :
                    days <= 3 ? <Badge variant="warning">Còn {days} ngày</Badge> :
                    <Badge variant="success">Còn {days} ngày</Badge>
                  )}
                  {b.status === 'overdue' && <Badge variant="error">Quá hạn</Badge>}
                  {eligibility?.ok && (
                    <RenewButton
                      borrowId={b.borrowId}
                      eligibility={eligibility}
                      renewalCount={b.renewalCount}
                      maxRenewals={MAX_RENEWALS}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {myReservations.length > 0 && (
        <Card title="Đặt giữ của bạn" href="/borrows?tab=reservations">
          <ul className="divide-y divide-slate-100">
            {myReservations.slice(0, 5).map((r) => {
              const hours = r.expiresAt
                ? Math.max(0, Math.ceil((new Date(r.expiresAt).getTime() - Date.now()) / (60 * 60 * 1000)))
                : null;
              return (
                <li key={r.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={`/books/${r.bookId}`} className="flex items-center gap-3 group flex-1 min-w-0">
                    <div className="w-10 h-14 rounded-md bg-slate-100 overflow-hidden flex-shrink-0 relative">
                      {r.coverUrl ? (
                        <Image
                          src={r.coverUrl}
                          alt=""
                          width={40}
                          height={56}
                          sizes="40px"
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[14px] text-slate-900 truncate group-hover:text-blue-600">
                        {r.title}
                      </div>
                      <div className="text-[12px] text-slate-500">
                        {r.status === 'waiting' ? `Đang ở vị trí #${r.position}` : 'Đã đến lượt — vui lòng xác nhận'}
                      </div>
                    </div>
                  </Link>
                  {r.status === 'pinned' && hours !== null ? (
                    <Badge variant={hours <= 6 ? 'warning' : 'success'}>{hours === 0 ? 'Hết hạn' : `Còn ~${hours}h`}</Badge>
                  ) : (
                    <Badge variant="info">Đang chờ</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-h3 text-slate-900">Đề xuất cho bạn</h2>
          <Link href="/books" className="text-[13px] font-semibold text-blue-600 hover:text-blue-700">
            Xem tất cả →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
          {recommended.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </div>

      <Card title="Hoạt động gần đây">
        {recentActivities.length === 0 ? (
          <EmptyHint message="Chưa có hoạt động nào." />
        ) : (
          <ul className="space-y-3">
            {recentActivities.map((a) => {
              const meta = parseMeta(a.metadata);
              return (
                <li key={a.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
                    {initials(a.actorName ?? 'HT')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-slate-700 leading-snug">
                      <span className="font-semibold text-slate-900">Bạn</span>{' '}
                      {ACTION_LABEL[a.action] ?? a.action}
                      {meta.title && (
                        <span className="text-slate-900 font-medium"> "{meta.title}"</span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{relativeTime(a.createdAt)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Greeting({ name, subtitle }: { name: string; subtitle: string }) {
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  return (
    <div>
      <h1 className="text-h1 text-slate-900">
        {greeting}, {name.split(' ').slice(-1)[0]} <span aria-hidden>👋</span>
      </h1>
      <p className="text-body text-slate-500 mt-1.5">{subtitle}</p>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent = 'info',
  href,
}: {
  icon: typeof Library;
  label: string;
  value: number;
  accent?: 'info' | 'success' | 'warning' | 'error';
  href?: string;
}) {
  const colors = {
    info: 'bg-blue-50 text-blue-600',
    success: 'bg-emerald-50 text-emerald-600',
    warning: 'bg-amber-50 text-amber-600',
    error: 'bg-red-50 text-red-600',
  } as const;

  const inner = (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-5 hover:shadow-card-hover hover:border-blue-100 hover:-translate-y-0.5 transition-all duration-[250ms] ease-std">
      <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', colors[accent])}>
        <Icon className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <div className="mt-3.5 text-[28px] font-bold text-slate-900 leading-none">{value.toLocaleString('vi-VN')}</div>
      <div className="text-[13px] text-slate-500 font-medium mt-1.5">{label}</div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function Card({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-h4 text-slate-900">{title}</h2>
        {href && (
          <Link href={href} className="text-[13px] font-semibold text-blue-600 hover:text-blue-700">
            Xem tất cả →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function EmptyHint({
  message,
  cta,
}: {
  message: string;
  cta?: { label: string; href: string };
}) {
  return (
    <div className="py-8 text-center">
      <p className="text-[13px] text-slate-500">{message}</p>
      {cta && (
        <Link href={cta.href} className="inline-block mt-2 text-[13px] font-semibold text-blue-600 hover:text-blue-700">
          {cta.label}
        </Link>
      )}
    </div>
  );
}

function parseMeta(json: string | null): { title?: string; member?: string; name?: string } {
  if (!json) return {};
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}
