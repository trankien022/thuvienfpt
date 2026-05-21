'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Role } from '@/lib/db/schema';
import { visibleGroupsForRole, isActiveNavItem, type NavGroup } from '@/lib/nav-config';

export function Sidebar({
  role,
  open = false,
  onClose,
}: {
  role: Role;
  open?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const groups = visibleGroupsForRole(role);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        aria-label="Điều hướng chính"
        className={cn(
          'fixed lg:sticky top-0 lg:top-16 h-screen lg:h-[calc(100vh-4rem)] z-40 lg:z-0 w-[260px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-std',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="lg:hidden h-16 flex items-center justify-between px-5 border-b border-slate-200">
          <span className="font-bold text-blue-600">Thư Viện FPT</span>
          <button
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Đóng menu điều hướng"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-5">
          {groups.map((group) => (
            <SidebarGroup
              key={group.label}
              group={group}
              pathname={pathname}
              onItemClick={onClose}
            />
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-slate-200">
          <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5">
            <p className="text-[12px] font-semibold text-blue-700 mb-1">Cần hỗ trợ?</p>
            <p className="text-[11px] text-slate-600 leading-snug">
              Liên hệ thủ thư để được giúp đỡ tìm tài liệu.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarGroup({
  group,
  pathname,
  onItemClick,
}: {
  group: NavGroup;
  pathname: string;
  onItemClick?: () => void;
}) {
  return (
    <div className="mb-6">
      <div className="px-3.5 mb-2 text-caption font-semibold text-slate-500 uppercase tracking-[0.05em]">
        {group.label}
      </div>
      <ul className="space-y-0.5">
        {group.items.map((item) => {
          const Icon = item.icon;
          const active = isActiveNavItem(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onItemClick}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-[14px] transition-colors duration-150 ease-std cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                  active
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                {active && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-full bg-blue-600"
                    aria-hidden
                  />
                )}
                <Icon
                  className="w-5 h-5 flex-shrink-0"
                  strokeWidth={active ? 2 : 1.75}
                  aria-hidden
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
