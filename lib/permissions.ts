import type { Borrow, Role } from '@/lib/db/schema';
import {
  MAX_RENEWALS,
  RENEWAL_WINDOW_DAYS,
  type RenewalReason,
} from '@/lib/constants/borrow';

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
};

export function isAdmin(user: SessionUser | null | undefined): boolean {
  return user?.role === 'admin';
}

export function isLibrarian(user: SessionUser | null | undefined): boolean {
  return user?.role === 'librarian' || user?.role === 'admin';
}

export function canManageBooks(user: SessionUser | null | undefined): boolean {
  return isLibrarian(user);
}

export function canApproveBorrows(user: SessionUser | null | undefined): boolean {
  return isLibrarian(user);
}

export function canManageMembers(user: SessionUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canBorrow(user: SessionUser | null | undefined): boolean {
  return !!user;
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Quản trị viên',
  librarian: 'Thủ thư',
  member: 'Độc giả',
};

const DAY_MS = 24 * 60 * 60 * 1000;

export type RenewalEligibility =
  | { ok: true }
  | { ok: false; reason: RenewalReason };

export function canRenewBorrow(
  borrow: Pick<Borrow, 'status' | 'dueAt' | 'renewalCount'>,
  hasWaitingReservation: boolean,
): RenewalEligibility {
  if (borrow.status === 'overdue') return { ok: false, reason: 'overdue' };
  if (borrow.status !== 'active') return { ok: false, reason: 'not_active' };
  if (!borrow.dueAt) return { ok: false, reason: 'not_active' };
  if (borrow.dueAt.getTime() < Date.now()) return { ok: false, reason: 'overdue' };
  if (borrow.renewalCount >= MAX_RENEWALS) return { ok: false, reason: 'cap_reached' };
  const daysToDue = (borrow.dueAt.getTime() - Date.now()) / DAY_MS;
  if (daysToDue > RENEWAL_WINDOW_DAYS) return { ok: false, reason: 'too_early' };
  if (hasWaitingReservation) return { ok: false, reason: 'reservation_waiting' };
  return { ok: true };
}
