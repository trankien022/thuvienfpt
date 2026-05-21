'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreVertical, Loader2, ShieldCheck, BookUser, User, Power } from 'lucide-react';
import { toast } from 'sonner';
import { updateRoleAction, toggleDisableAction } from '@/lib/actions/members';
import type { Role } from '@/lib/db/schema';

export function MemberRowActions({
  userId,
  currentRole,
  disabled,
  isSelf,
}: {
  userId: string;
  currentRole: Role;
  disabled: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function setRole(role: Role) {
    if (role === currentRole) return;
    startTransition(async () => {
      const res = await updateRoleAction(userId, role);
      if (res.ok) {
        toast.success(res.message ?? 'Đã cập nhật');
        router.refresh();
      } else toast.error(res.error);
    });
  }

  function toggle() {
    startTransition(async () => {
      const res = await toggleDisableAction(userId);
      if (res.ok) {
        toast.success(res.message ?? 'Đã cập nhật');
        router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        aria-label="Hành động"
        disabled={isPending}
      >
        {isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <MoreVertical className="w-4 h-4" strokeWidth={1.75} />
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="min-w-[200px] bg-white rounded-xl border border-slate-200 shadow-dropdown p-1.5 animate-scale-in z-50"
        >
          <SectionLabel>Đổi vai trò</SectionLabel>
          <RoleItem icon={ShieldCheck} label="Quản trị viên" active={currentRole === 'admin'} onClick={() => setRole('admin')} />
          <RoleItem icon={BookUser} label="Thủ thư" active={currentRole === 'librarian'} onClick={() => setRole('librarian')} />
          <RoleItem icon={User} label="Độc giả" active={currentRole === 'member'} onClick={() => setRole('member')} disabled={isSelf} />
          <DropdownMenu.Separator className="h-px bg-slate-100 my-1" />
          <DropdownMenu.Item
            onSelect={(e) => {
              e.preventDefault();
              if (!isSelf) toggle();
            }}
            disabled={isSelf}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-md text-[13px] font-medium text-red-600 hover:bg-red-50 cursor-pointer outline-none data-[highlighted]:bg-red-50 data-[disabled]:text-slate-300 data-[disabled]:cursor-not-allowed data-[disabled]:hover:bg-transparent"
          >
            <Power className="w-4 h-4" strokeWidth={1.75} />
            {disabled ? 'Kích hoạt lại' : 'Vô hiệu hoá'}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-3.5 pt-2 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-[0.05em]">{children}</div>;
}

function RoleItem({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: typeof ShieldCheck;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <DropdownMenu.Item
      onSelect={(e) => {
        e.preventDefault();
        if (!disabled) onClick();
      }}
      disabled={disabled}
      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-md text-[13px] cursor-pointer outline-none data-[highlighted]:bg-blue-50 data-[disabled]:text-slate-300 data-[disabled]:cursor-not-allowed ${
        active ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600'
      }`}
    >
      <Icon className="w-4 h-4" strokeWidth={1.75} />
      {label}
      {active && <span className="ml-auto text-[11px] text-blue-600">✓</span>}
    </DropdownMenu.Item>
  );
}
