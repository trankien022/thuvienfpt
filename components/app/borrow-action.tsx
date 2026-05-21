'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Undo2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  approveBorrowAction,
  rejectBorrowAction,
  returnBorrowAction,
  cancelBorrowAction,
} from '@/lib/actions/borrows';

type Action = 'approve' | 'reject' | 'return' | 'cancel';

const ACTION_FNS: Record<Action, (id: string) => Promise<{ ok: boolean; message?: string; error?: string }>> = {
  approve: async (id) => {
    const r = await approveBorrowAction(id);
    return r.ok ? { ok: true, message: r.message } : { ok: false, error: r.error };
  },
  reject: async (id) => {
    const r = await rejectBorrowAction(id);
    return r.ok ? { ok: true, message: r.message } : { ok: false, error: r.error };
  },
  return: async (id) => {
    const r = await returnBorrowAction(id);
    return r.ok ? { ok: true, message: r.message } : { ok: false, error: r.error };
  },
  cancel: async (id) => {
    const r = await cancelBorrowAction(id);
    return r.ok ? { ok: true, message: r.message } : { ok: false, error: r.error };
  },
};

export function BorrowAction({
  borrowId,
  action,
}: {
  borrowId: string;
  action: Action;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const config: Record<Action, { variant: 'primary' | 'secondary' | 'ghost' | 'danger'; label: string; icon: typeof Check }> = {
    approve: { variant: 'primary', label: 'Duyệt', icon: Check },
    reject: { variant: 'ghost', label: 'Từ chối', icon: X },
    return: { variant: 'secondary', label: 'Trả sách', icon: Undo2 },
    cancel: { variant: 'ghost', label: 'Hủy', icon: X },
  };
  const c = config[action];
  const Icon = c.icon;

  function onClick() {
    startTransition(async () => {
      const res = await ACTION_FNS[action](borrowId);
      if (res.ok) {
        toast.success(res.message ?? 'Đã thực hiện');
        router.refresh();
      } else {
        toast.error(res.error ?? 'Có lỗi xảy ra');
        router.refresh();
      }
    });
  }

  return (
    <Button variant={c.variant} size="xs" onClick={onClick} disabled={isPending}>
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" strokeWidth={2} />}
      {c.label}
    </Button>
  );
}
