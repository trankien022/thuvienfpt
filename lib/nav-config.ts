import { LayoutDashboard, Library, BookOpen, Users, Settings, Mail, type LucideIcon } from 'lucide-react';
import type { Role } from '@/lib/db/schema';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Khám phá',
    items: [
      {
        href: '/dashboard',
        label: 'Tổng quan',
        icon: LayoutDashboard,
        roles: ['admin', 'librarian', 'member'],
      },
      {
        href: '/books',
        label: 'Kho sách',
        icon: Library,
        roles: ['admin', 'librarian', 'member'],
      },
      {
        href: '/borrows',
        label: 'Mượn / Trả',
        icon: BookOpen,
        roles: ['admin', 'librarian', 'member'],
      },
    ],
  },
  {
    label: 'Quản lý',
    items: [
      { href: '/members', label: 'Độc giả', icon: Users, roles: ['admin'] },
      {
        href: '/admin/books',
        label: 'Quản lý sách',
        icon: Settings,
        roles: ['admin', 'librarian'],
      },
      { href: '/admin/emails', label: 'Nhật ký email', icon: Mail, roles: ['admin'] },
    ],
  },
];

export function visibleGroupsForRole(role: Role): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}

export function isActiveNavItem(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(href + '/');
}
