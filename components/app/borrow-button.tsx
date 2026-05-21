'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { requestBorrowAction } from '@/lib/actions/borrows';

export function BorrowButton({
  bookId,
  available,
  hasOpenRequest,
  className,
}: {
  bookId: string;
  available: boolean;
  hasOpenRequest: boolean;
  className?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    startTransition(async () => {
      const res = await requestBorrowAction(bookId);
      if (res.ok) {
        toast.success(res.message ?? 'Đã gửi yêu cầu mượn');
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  if (hasOpenRequest) {
    return (
      <Button variant="secondary" className={className} disabled>
        Đã yêu cầu mượn
      </Button>
    );
  }

  return (
    <Button
      onClick={onClick}
      disabled={!available || isPending}
      className={className}
    >
      {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" strokeWidth={1.75} />}
      {available ? 'Mượn sách' : 'Đã hết'}
    </Button>
  );
}
