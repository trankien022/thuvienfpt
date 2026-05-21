'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { createReservationAction } from '@/lib/actions/reservations';

export function ReservationButton({
  bookId,
  className,
}: {
  bookId: string;
  className?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    startTransition(async () => {
      const res = await createReservationAction(bookId);
      if (res.ok) {
        toast.success(res.message ?? 'Đã đặt giữ');
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Button onClick={onClick} disabled={isPending} className={className}>
      {isPending ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Bookmark className="w-4 h-4" strokeWidth={1.75} />
      )}
      Đặt giữ chỗ
    </Button>
  );
}
