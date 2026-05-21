'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Check, X, Loader2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { initials, formatDate } from '@/lib/utils';
import {
  cancelReservationAction,
  confirmReservationAction,
  librarianCancelReservationAction,
} from '@/lib/actions/reservations';
import type { ReservationStatus } from '@/lib/db/schema';
import { cn } from '@/lib/utils';

type Row = {
  reservationId: string;
  status: ReservationStatus;
  position: number;
  pinnedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  bookId: string;
  bookTitle: string;
  bookCover: string | null;
  bookAuthor: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
};

export function ReservationTable({
  rows,
  isLibrarian,
  currentUserId,
}: {
  rows: Row[];
  isLibrarian: boolean;
  currentUserId: string;
}) {
  if (rows.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <Th>Sách</Th>
              {isLibrarian && <Th>Người đặt giữ</Th>}
              <Th>Vị trí</Th>
              <Th>Đến lượt</Th>
              <Th>Trạng thái</Th>
              <Th align="right">Hành động</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <ReservationRow
                key={row.reservationId}
                row={row}
                isLibrarian={isLibrarian}
                isOwner={row.memberId === currentUserId}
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

function ReservationRow({
  row,
  isLibrarian,
  isOwner,
  striped,
}: {
  row: Row;
  isLibrarian: boolean;
  isOwner: boolean;
  striped?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const expiresAt = row.expiresAt ? new Date(row.expiresAt) : null;
  const hoursLeft = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / (60 * 60 * 1000))) : null;

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(r.message ?? 'Đã thực hiện');
        router.refresh();
      } else toast.error(r.error ?? 'Có lỗi xảy ra');
    });
  }

  return (
    <tr
      className={cn(
        'transition-colors duration-200 ease-std',
        striped ? 'bg-slate-50/50' : 'bg-white',
        'hover:bg-blue-50',
      )}
    >
      <td className="px-5 py-3.5">
        <Link href={`/books/${row.bookId}`} className="flex items-center gap-3 group">
          <div className="w-10 h-14 rounded-md bg-slate-100 overflow-hidden flex-shrink-0">
            {row.bookCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.bookCover} alt="" className="w-full h-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="font-medium text-[14px] text-slate-900 truncate group-hover:text-blue-600 max-w-[280px]">
              {row.bookTitle}
            </div>
            <div className="text-[12px] text-slate-500 truncate">{row.bookAuthor}</div>
          </div>
        </Link>
      </td>

      {isLibrarian && (
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-[12px]">
              {initials(row.memberName)}
            </div>
            <div>
              <div className="text-[13px] font-medium text-slate-900">{row.memberName}</div>
              <div className="text-[12px] text-slate-500">{row.memberEmail}</div>
            </div>
          </div>
        </td>
      )}

      <td className="px-5 py-3.5 text-[13px] text-slate-700 font-medium">
        {row.status === 'waiting' || row.status === 'pinned'
          ? `#${row.position}`
          : <span className="text-slate-400">—</span>}
      </td>

      <td className="px-5 py-3.5 text-[13px] text-slate-700">
        {row.status === 'pinned' && expiresAt ? (
          <div className="flex flex-col">
            <span>{formatDate(expiresAt, true)}</span>
            <span className={cn('text-[11px] mt-0.5', hoursLeft !== null && hoursLeft <= 6 ? 'text-amber-600 font-medium' : 'text-slate-500')}>
              {hoursLeft === 0 ? 'Hết hạn xác nhận' : `Còn ~${hoursLeft}h`}
            </span>
          </div>
        ) : row.status === 'waiting' ? (
          <span className="text-slate-500">Đợi sách trả</span>
        ) : (
          <span className="text-slate-500">{formatDate(row.createdAt)}</span>
        )}
      </td>

      <td className="px-5 py-3.5">
        <StatusBadge status={row.status} />
      </td>

      <td className="px-5 py-3.5 text-right">
        <div className="inline-flex items-center gap-2">
          {row.status === 'pinned' && isOwner && (
            <Button size="xs" onClick={() => run(() => confirmReservationAction(row.reservationId))} disabled={isPending}>
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Xác nhận
            </Button>
          )}
          {(row.status === 'waiting' || row.status === 'pinned') && isOwner && (
            <Button variant="ghost" size="xs" onClick={() => run(() => cancelReservationAction(row.reservationId))} disabled={isPending}>
              <X className="w-3.5 h-3.5" />
              Huỷ
            </Button>
          )}
          {(row.status === 'waiting' || row.status === 'pinned') && isLibrarian && !isOwner && (
            <Button variant="ghost" size="xs" onClick={() => run(() => librarianCancelReservationAction(row.reservationId))} disabled={isPending}>
              <X className="w-3.5 h-3.5" />
              Huỷ
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

function StatusBadge({ status }: { status: ReservationStatus }) {
  switch (status) {
    case 'waiting':
      return (
        <Badge variant="info">
          <Bookmark className="w-3 h-3" strokeWidth={2} />
          Đang chờ
        </Badge>
      );
    case 'pinned':
      return (
        <Badge variant="warning">
          <Clock className="w-3 h-3" strokeWidth={2} />
          Đến lượt
        </Badge>
      );
    case 'fulfilled':
      return <Badge variant="success">Đã mượn</Badge>;
    case 'expired':
      return <Badge variant="error">Hết hạn</Badge>;
    case 'cancelled':
      return <Badge variant="neutral">Đã huỷ</Badge>;
  }
}
