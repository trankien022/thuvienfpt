'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Check, X, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  cancelReservationAction,
  confirmReservationAction,
} from '@/lib/actions/reservations';

type Props = {
  reservation: {
    id: string;
    status: 'waiting' | 'pinned';
    position: number;
    expiresAt: string | null;
  };
};

function hoursLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (60 * 60 * 1000));
}

export function ReservationStatusCard({ reservation }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hours, setHours] = useState<number | null>(() => hoursLeft(reservation.expiresAt));

  useEffect(() => {
    if (reservation.status !== 'pinned') return;
    const interval = window.setInterval(() => {
      setHours(hoursLeft(reservation.expiresAt));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [reservation.expiresAt, reservation.status]);

  function handleCancel() {
    startTransition(async () => {
      const res = await cancelReservationAction(reservation.id);
      if (res.ok) {
        toast.success(res.message ?? 'Đã huỷ');
        router.refresh();
      } else toast.error(res.error);
    });
  }

  function handleConfirm() {
    startTransition(async () => {
      const res = await confirmReservationAction(reservation.id);
      if (res.ok) {
        toast.success(res.message ?? 'Đã xác nhận');
        router.push('/borrows?tab=active');
        router.refresh();
      } else toast.error(res.error);
    });
  }

  if (reservation.status === 'waiting') {
    return (
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-blue-600 flex items-center justify-center flex-shrink-0">
            <Bookmark className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="flex-1">
            <p className="text-[14px] font-semibold text-blue-700">
              Bạn đang ở vị trí #{reservation.position}
            </p>
            <p className="text-[13px] text-slate-600 mt-1">
              Hệ thống sẽ gửi email cho bạn ngay khi sách trở lại. Bạn có 48h để xác nhận mượn.
            </p>
            <div className="mt-3">
              <Button variant="ghost" size="sm" onClick={handleCancel} disabled={isPending}>
                {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                Huỷ đặt giữ
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // pinned
  const expired = hours !== null && hours === 0;
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-white text-emerald-600 flex items-center justify-center flex-shrink-0">
          <Check className="w-5 h-5" strokeWidth={2} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[14px] font-semibold text-emerald-700">Sách đã sẵn sàng cho bạn!</p>
            {hours !== null && (
              <Badge variant={expired ? 'error' : hours <= 6 ? 'warning' : 'success'}>
                <Clock className="w-3 h-3" strokeWidth={2} />
                {expired ? 'Đã hết hạn' : `Còn ~${hours}h xác nhận`}
              </Badge>
            )}
          </div>
          <p className="text-[13px] text-slate-600 mt-1">
            Vui lòng xác nhận trong 48 giờ. Sau thời gian này, sách sẽ chuyển cho người tiếp theo.
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={handleConfirm} disabled={isPending || expired}>
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Xác nhận mượn ngay
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCancel} disabled={isPending}>
              <X className="w-3.5 h-3.5" />
              Huỷ
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
