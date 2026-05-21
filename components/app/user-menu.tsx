'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogOut, ChevronDown, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { logoutAction } from '@/lib/actions/auth';
import { RoleBadge } from './role-badge';
import { initials } from '@/lib/utils';
import type { Role } from '@/lib/db/schema';

export function UserMenu({
  name,
  email,
  role,
  avatarUrl,
}: {
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function onLogout() {
    startTransition(async () => {
      await logoutAction();
      toast.success('Đã đăng xuất');
      router.replace('/login');
      router.refresh();
    });
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="inline-flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        aria-label="Mở menu người dùng"
      >
        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-[13px]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={name} className="w-full h-full rounded-full object-cover" />
          ) : (
            initials(name)
          )}
        </div>
        <div className="hidden md:flex flex-col items-start leading-tight">
          <span className="text-[13px] font-semibold text-slate-900">{name}</span>
          <span className="text-[11px] text-slate-500">{email}</span>
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400 hidden md:block" strokeWidth={1.75} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="min-w-[240px] bg-white rounded-xl border border-slate-200 shadow-dropdown p-1.5 animate-scale-in z-50"
        >
          <div className="px-3.5 py-3 border-b border-slate-100">
            <div className="text-[13px] font-semibold text-slate-900">{name}</div>
            <div className="text-[12px] text-slate-500 mb-2">{email}</div>
            <RoleBadge role={role} />
          </div>
          <DropdownMenu.Item
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-md text-[13px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 cursor-pointer outline-none data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-600"
            onSelect={() => router.push('/dashboard')}
          >
            <UserIcon className="w-4 h-4" strokeWidth={1.75} />
            Hồ sơ của tôi
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="h-px bg-slate-100 my-1" />
          <DropdownMenu.Item
            disabled={isPending}
            onSelect={(e) => {
              e.preventDefault();
              onLogout();
            }}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-md text-[13px] font-medium text-red-600 hover:bg-red-50 cursor-pointer outline-none data-[highlighted]:bg-red-50"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            {isPending ? 'Đang đăng xuất...' : 'Đăng xuất'}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
