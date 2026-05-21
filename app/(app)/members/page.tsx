import { redirect } from 'next/navigation';
import { Search, Users } from 'lucide-react';
import { and, asc, desc, eq, like, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { users, borrows } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageMembers } from '@/lib/permissions';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { RoleBadge } from '@/components/app/role-badge';
import { MemberRowActions } from '@/components/app/member-row-actions';
import { formatDate, initials, cn } from '@/lib/utils';
import type { Role } from '@/lib/db/schema';

type SP = { q?: string; role?: string };

export default async function MembersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await auth();
  if (!canManageMembers(session?.user)) redirect('/dashboard');
  const sp = await searchParams;
  const q = sp.q?.trim() ?? '';
  const roleFilter = sp.role && ['admin', 'librarian', 'member'].includes(sp.role) ? (sp.role as Role) : null;

  const conds = [];
  if (q) conds.push(or(like(users.name, `%${q}%`), like(users.email, `%${q}%`)));
  if (roleFilter) conds.push(eq(users.role, roleFilter));
  const where = conds.length ? and(...conds) : undefined;

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      avatarUrl: users.avatarUrl,
      disabled: users.disabled,
      createdAt: users.createdAt,
      activeBorrows: sql<number>`(
        select count(*) from ${borrows}
        where ${borrows.userId} = ${users.id}
          and ${borrows.status} in ('active','overdue','pending')
      )`.as('active_borrows'),
    })
    .from(users)
    .where(where ?? sql`1=1`)
    .orderBy(asc(users.role), desc(users.createdAt));

  const counts = {
    total: rows.length,
    admin: rows.filter((r) => r.role === 'admin').length,
    librarian: rows.filter((r) => r.role === 'librarian').length,
    member: rows.filter((r) => r.role === 'member').length,
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-h1 text-slate-900">Quản lý độc giả</h1>
        <p className="text-body text-slate-500 mt-1.5">
          Phân quyền, vô hiệu hoá và theo dõi hoạt động của các thành viên thư viện.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <SummaryCard label="Tổng số" value={counts.total} accent="info" />
        <SummaryCard label="Quản trị viên" value={counts.admin} accent="info" />
        <SummaryCard label="Thủ thư" value={counts.librarian} accent="success" />
        <SummaryCard label="Độc giả" value={counts.member} accent="neutral" />
      </div>

      <form className="bg-white border border-slate-200 rounded-2xl shadow-card p-5 mb-6" action="/members" method="get">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_220px_120px] gap-3">
          <div className="relative">
            <label htmlFor="members-search" className="sr-only">Tìm thành viên</label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
              strokeWidth={1.75}
              aria-hidden
            />
            <Input
              id="members-search"
              name="q"
              type="search"
              placeholder="Tìm theo tên hoặc email..."
              defaultValue={q}
              hasIconLeft
            />
          </div>
          <select
            name="role"
            aria-label="Lọc theo vai trò"
            defaultValue={roleFilter ?? ''}
            className="appearance-none w-full h-11 rounded-xl border-[1.5px] border-slate-200 bg-white px-4 pr-9 text-[14px] text-slate-900 cursor-pointer transition-all duration-200 ease-std hover:border-slate-300 focus:outline-none focus:border-blue-600 focus:shadow-focus-blue"
          >
            <option value="">Tất cả vai trò</option>
            <option value="admin">Quản trị viên</option>
            <option value="librarian">Thủ thư</option>
            <option value="member">Độc giả</option>
          </select>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-blue-600 text-white font-semibold text-[14px] hover:bg-blue-700 active:bg-blue-800 shadow-btn-primary hover:shadow-btn-primary-hover transition-all duration-200 ease-std cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Lọc
          </button>
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyMembers />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <Th>Thành viên</Th>
                  <Th>Vai trò</Th>
                  <Th>Đang mượn</Th>
                  <Th>Trạng thái</Th>
                  <Th>Ngày tham gia</Th>
                  <Th align="right" />
                </tr>
              </thead>
              <tbody>
                {rows.map((u, idx) => (
                  <tr
                    key={u.id}
                    className={cn(
                      'transition-colors duration-200 ease-std',
                      idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white',
                      'hover:bg-blue-50',
                    )}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-[14px]">
                          {u.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={u.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            initials(u.name)
                          )}
                        </div>
                        <div>
                          <div className="text-[14px] font-medium text-slate-900">
                            {u.name}
                            {u.id === session!.user.id && (
                              <span className="ml-1.5 text-[11px] text-blue-600 font-semibold">(Bạn)</span>
                            )}
                          </div>
                          <div className="text-[12px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700 font-medium">
                      {Number(u.activeBorrows) > 0 ? (
                        <span className="text-blue-600">{Number(u.activeBorrows)} sách</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {u.disabled ? (
                        <Badge variant="error">Đã vô hiệu</Badge>
                      ) : (
                        <Badge variant="success">Hoạt động</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <MemberRowActions
                        userId={u.id}
                        currentRole={u.role}
                        disabled={u.disabled}
                        isSelf={u.id === session!.user.id}
                      />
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

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: 'info' | 'success' | 'neutral';
}) {
  const colors = {
    info: 'bg-blue-50 text-blue-600',
    success: 'bg-emerald-50 text-emerald-600',
    neutral: 'bg-slate-100 text-slate-700',
  } as const;
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-4 flex items-center gap-3">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colors[accent])}>
        <Users className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <div>
        <div className="text-[20px] font-bold text-slate-900 leading-none">{value}</div>
        <div className="text-[12px] text-slate-500 mt-1">{label}</div>
      </div>
    </div>
  );
}

function EmptyMembers() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card">
      <EmptyState
        icon={<Users className="w-7 h-7" strokeWidth={1.5} aria-hidden />}
        title="Không có kết quả"
        description="Thử thay đổi từ khoá hoặc bộ lọc."
      />
    </div>
  );
}
