import { redirect } from 'next/navigation';
import { desc } from 'drizzle-orm';
import { Mail, AlertTriangle, CheckCircle2, Ban } from 'lucide-react';
import { db } from '@/lib/db';
import { emailLog } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageMembers } from '@/lib/permissions';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate, cn } from '@/lib/utils';

export default async function EmailLogPage() {
  const session = await auth();
  if (!canManageMembers(session?.user)) redirect('/dashboard');

  const rows = await db
    .select()
    .from(emailLog)
    .orderBy(desc(emailLog.sentAt))
    .limit(50);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-h1 text-slate-900">Nhật ký email</h1>
        <p className="text-body text-slate-500 mt-1.5">
          50 email gần nhất hệ thống đã gửi (hoặc bỏ qua). Dùng để kiểm tra template và độ tin cậy provider.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card">
          <EmptyState
            icon={<Mail className="w-7 h-7" strokeWidth={1.5} aria-hidden />}
            title="Chưa có email nào được gửi"
            description="Khi hệ thống gửi nhắc hạn, xác nhận đặt giữ hoặc thông báo, các bản ghi sẽ xuất hiện ở đây."
          />
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <Th>Thời điểm</Th>
                  <Th>Template</Th>
                  <Th>Người nhận</Th>
                  <Th>Trạng thái</Th>
                  <Th>Provider ID</Th>
                  <Th>Ghi chú</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr
                    key={r.id}
                    className={cn(
                      'transition-colors duration-200 ease-std',
                      idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white',
                      'hover:bg-blue-50',
                    )}
                  >
                    <td className="px-5 py-3.5 text-[13px] text-slate-700 whitespace-nowrap">
                      {formatDate(r.sentAt, true)}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-900 font-mono">{r.template}</td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700">{r.toEmail}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-slate-500 font-mono truncate max-w-[180px]">
                      {r.providerId ?? '—'}
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-slate-500 max-w-[260px]">
                      {r.error ? (
                        <span className="text-red-600">{r.error}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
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

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-[12px] font-semibold text-slate-500 uppercase tracking-[0.04em] px-5 py-3.5 text-left">
      {children}
    </th>
  );
}

function StatusBadge({ status }: { status: 'sent' | 'failed' | 'skipped' }) {
  switch (status) {
    case 'sent':
      return (
        <Badge variant="success">
          <CheckCircle2 className="w-3 h-3" strokeWidth={2} aria-hidden />
          Đã gửi
        </Badge>
      );
    case 'failed':
      return (
        <Badge variant="error">
          <AlertTriangle className="w-3 h-3" strokeWidth={2} aria-hidden />
          Thất bại
        </Badge>
      );
    case 'skipped':
      return (
        <Badge variant="neutral">
          <Ban className="w-3 h-3" strokeWidth={2} aria-hidden />
          Bỏ qua
        </Badge>
      );
  }
}
