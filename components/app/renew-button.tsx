'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { renewBorrowAction } from '@/lib/actions/borrows';
import { RENEWAL_REASON_TEXT, type RenewalReason } from '@/lib/constants/borrow';

type Props = {
  borrowId: string;
  eligibility: { ok: true } | { ok: false; reason: RenewalReason };
  renewalCount: number;
  maxRenewals?: number;
  size?: 'sm' | 'md';
};

export function RenewButton({
  borrowId,
  eligibility,
  renewalCount,
  maxRenewals = 2,
  size = 'sm',
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const res = await renewBorrowAction(borrowId);
      if (res.ok) {
        toast.success(res.message ?? 'Đã gia hạn');
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  const tooltip = eligibility.ok
    ? `Còn ${maxRenewals - renewalCount} lần gia hạn`
    : RENEWAL_REASON_TEXT[eligibility.reason];

  return (
    <Button
      variant={eligibility.ok ? 'secondary' : 'ghost'}
      size={size}
      onClick={onClick}
      disabled={!eligibility.ok || isPending}
      title={tooltip}
    >
      {isPending ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
      )}
      Gia hạn
      {renewalCount > 0 && (
        <span className="ml-0.5 text-[11px] opacity-70">{renewalCount}/{maxRenewals}</span>
      )}
    </Button>
  );
}
