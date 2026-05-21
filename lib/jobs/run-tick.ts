import { and, eq, inArray, isNotNull, lt, lte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { borrows, books, reservations, systemState, users } from '@/lib/db/schema';
import { sendEmail } from '@/lib/email/send';
import {
  renderBorrowDueSoon,
  renderBorrowDueToday,
  renderBorrowOverdue,
  renderReservationExpired,
} from '@/lib/email/templates';
import { promoteNextReservation } from './promote-next';

const TICK_THROTTLE_MS = 60 * 1000;
const TICK_KEY = 'last_tick_at';

const DAY_MS = 24 * 60 * 60 * 1000;

type ReminderOffset = 'due_soon' | 'due_today' | 'overdue_3' | 'overdue_6' | 'overdue_9';

function offsetForBorrow(dueAt: Date | null): ReminderOffset | null {
  if (!dueAt) return null;
  const days = Math.floor((dueAt.getTime() - Date.now()) / DAY_MS);
  if (days === 0) return 'due_today';
  if (days > 0 && days <= 3) return 'due_soon';
  const overdue = -days;
  if (overdue >= 9) return 'overdue_9';
  if (overdue >= 6) return 'overdue_6';
  if (overdue >= 3) return 'overdue_3';
  return null;
}

function parseNotified(json: string | null): Partial<Record<ReminderOffset, number>> {
  if (!json) return {};
  try {
    return JSON.parse(json) as Partial<Record<ReminderOffset, number>>;
  } catch {
    return {};
  }
}

async function shouldRun(): Promise<boolean> {
  const [row] = await db.select().from(systemState).where(eq(systemState.key, TICK_KEY)).limit(1);
  if (!row) return true;
  const last = Number(row.value);
  if (!Number.isFinite(last)) return true;
  return Date.now() - last >= TICK_THROTTLE_MS;
}

async function markTick() {
  const now = String(Date.now());
  await db
    .insert(systemState)
    .values({ key: TICK_KEY, value: now, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: systemState.key,
      set: { value: now, updatedAt: new Date() },
    });
}

async function stepMarkOverdue() {
  await db
    .update(borrows)
    .set({ status: 'overdue' })
    .where(and(eq(borrows.status, 'active'), lt(borrows.dueAt, new Date())));
}

async function stepSendBorrowReminders() {
  const cutoffSoon = new Date(Date.now() + 4 * DAY_MS);
  const candidates = await db
    .select({
      id: borrows.id,
      userId: borrows.userId,
      bookId: borrows.bookId,
      dueAt: borrows.dueAt,
      notifiedAt: borrows.notifiedAt,
      memberName: users.name,
      memberEmail: users.email,
      bookTitle: books.title,
    })
    .from(borrows)
    .innerJoin(users, eq(borrows.userId, users.id))
    .innerJoin(books, eq(borrows.bookId, books.id))
    .where(
      and(
        inArray(borrows.status, ['active', 'overdue']),
        isNotNull(borrows.dueAt),
        lte(borrows.dueAt, cutoffSoon),
      ),
    );

  for (const c of candidates) {
    const offset = offsetForBorrow(c.dueAt);
    if (!offset) continue;
    const map = parseNotified(c.notifiedAt);
    if (map[offset]) continue;

    const days = Math.floor((c.dueAt!.getTime() - Date.now()) / DAY_MS);
    const baseInput = {
      memberName: c.memberName,
      bookTitle: c.bookTitle,
      bookId: c.bookId,
      dueAt: c.dueAt!,
      daysFromNow: days,
    };

    let rendered;
    let template: 'borrow.due_soon' | 'borrow.due_today' | 'borrow.overdue_3' | 'borrow.overdue_6' | 'borrow.overdue_9';
    switch (offset) {
      case 'due_soon':
        rendered = renderBorrowDueSoon(baseInput);
        template = 'borrow.due_soon';
        break;
      case 'due_today':
        rendered = renderBorrowDueToday(baseInput);
        template = 'borrow.due_today';
        break;
      case 'overdue_3':
        rendered = renderBorrowOverdue(baseInput, 3);
        template = 'borrow.overdue_3';
        break;
      case 'overdue_6':
        rendered = renderBorrowOverdue(baseInput, 6);
        template = 'borrow.overdue_6';
        break;
      case 'overdue_9':
        rendered = renderBorrowOverdue(baseInput, 9);
        template = 'borrow.overdue_9';
        break;
    }

    const result = await sendEmail({
      ...rendered,
      to: c.memberEmail,
      template,
      entityType: 'borrow',
      entityId: c.id,
    });

    if (result.ok || result.reason === 'duplicate') {
      const next = { ...map, [offset]: Date.now() };
      await db.update(borrows).set({ notifiedAt: JSON.stringify(next) }).where(eq(borrows.id, c.id));
    }
  }
}

async function stepExpirePinnedReservations() {
  const expired = await db
    .select({
      id: reservations.id,
      userId: reservations.userId,
      bookId: reservations.bookId,
      memberName: users.name,
      memberEmail: users.email,
      bookTitle: books.title,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(books, eq(reservations.bookId, books.id))
    .where(
      and(
        eq(reservations.status, 'pinned'),
        isNotNull(reservations.expiresAt),
        lt(reservations.expiresAt, new Date()),
      ),
    );

  for (const r of expired) {
    await db
      .update(reservations)
      .set({ status: 'expired', cancelledAt: new Date(), cancelReason: 'expired' })
      .where(eq(reservations.id, r.id));

    void sendEmail({
      ...renderReservationExpired({ memberName: r.memberName, bookTitle: r.bookTitle }),
      to: r.memberEmail,
      template: 'reservation.expired',
      entityType: 'reservation',
      entityId: r.id,
    });

    // The expired pin freed a copy that was being held — try to promote the next waiter for this book.
    await promoteNextReservation(r.bookId);
  }
}

async function stepPinFreeWaiters() {
  // For any book where availableCopies > 0 AND a waiting reservation exists, pin the head.
  const candidates = await db
    .select({
      bookId: reservations.bookId,
      available: books.availableCopies,
    })
    .from(reservations)
    .innerJoin(books, eq(reservations.bookId, books.id))
    .where(and(eq(reservations.status, 'waiting'), sql`${books.availableCopies} > 0`))
    .groupBy(reservations.bookId);

  for (const c of candidates) {
    const pinned = await promoteNextReservation(c.bookId);
    if (pinned) {
      // Hold the freed copy by decrementing availableCopies (since reservation is now pinned).
      await db
        .update(books)
        .set({ availableCopies: sql`max(${books.availableCopies} - 1, 0)` })
        .where(eq(books.id, c.bookId));
    }
  }
}

export async function runTick(): Promise<void> {
  if (!(await shouldRun())) return;
  await markTick();

  for (const [name, fn] of [
    ['markOverdue', stepMarkOverdue],
    ['borrowReminders', stepSendBorrowReminders],
    ['expirePinned', stepExpirePinnedReservations],
    ['pinFreeWaiters', stepPinFreeWaiters],
  ] as const) {
    try {
      await fn();
    } catch (err) {
      console.error(`[tick] ${name} failed`, err);
    }
  }
}
