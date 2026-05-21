'use server';

import { revalidatePath } from 'next/cache';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  activities,
  books,
  borrows,
  reservations,
  users,
} from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canApproveBorrows, canBorrow } from '@/lib/permissions';
import { sendEmail } from '@/lib/email/send';
import { renderReservationExpired } from '@/lib/email/templates';
import { promoteNextReservation } from '@/lib/jobs/promote-next';

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const BORROW_DAYS = 14;

async function nextPosition(bookId: string): Promise<number> {
  const [{ maxPos }] = await db
    .select({ maxPos: sql<number>`coalesce(max(${reservations.position}), 0)` })
    .from(reservations)
    .where(and(eq(reservations.bookId, bookId), inArray(reservations.status, ['waiting', 'pinned'])));
  return Number(maxPos) + 1;
}

export async function createReservationAction(bookId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || !canBorrow(session.user)) {
    return { ok: false, error: 'Bạn cần đăng nhập để đặt giữ' };
  }
  const userId = session.user.id;

  const [book] = await db.select().from(books).where(eq(books.id, bookId)).limit(1);
  if (!book) return { ok: false, error: 'Không tìm thấy sách' };
  if (book.availableCopies > 0) {
    return { ok: false, error: 'Sách hiện còn — vui lòng dùng nút "Mượn sách"' };
  }

  const existingActive = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(
      and(
        eq(reservations.userId, userId),
        eq(reservations.bookId, bookId),
        inArray(reservations.status, ['waiting', 'pinned']),
      ),
    )
    .limit(1);
  if (existingActive.length > 0) {
    return { ok: false, error: 'Bạn đã có đặt giữ đang hoạt động cho cuốn này' };
  }

  const existingBorrow = await db
    .select({ id: borrows.id })
    .from(borrows)
    .where(
      and(
        eq(borrows.userId, userId),
        eq(borrows.bookId, bookId),
        inArray(borrows.status, ['pending', 'active', 'overdue']),
      ),
    )
    .limit(1);
  if (existingBorrow.length > 0) {
    return { ok: false, error: 'Bạn đang mượn cuốn này, không cần đặt giữ' };
  }

  const position = await nextPosition(bookId);
  const [created] = await db
    .insert(reservations)
    .values({ userId, bookId, status: 'waiting', position })
    .returning();

  await db.insert(activities).values({
    actorId: userId,
    action: 'reservation.created',
    entityType: 'reservation',
    entityId: created.id,
    metadata: JSON.stringify({ title: book.title, position }),
  });

  revalidatePath('/books');
  revalidatePath(`/books/${bookId}`);
  revalidatePath('/borrows');
  revalidatePath('/dashboard');
  return { ok: true, message: `Đã đặt giữ — bạn ở vị trí #${position}` };
}

export async function cancelReservationAction(reservationId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: 'Cần đăng nhập' };

  const [r] = await db.select().from(reservations).where(eq(reservations.id, reservationId)).limit(1);
  if (!r) return { ok: false, error: 'Không tìm thấy đặt giữ' };
  if (r.userId !== session.user.id) return { ok: false, error: 'Bạn không có quyền huỷ đặt giữ này' };
  if (r.status !== 'waiting' && r.status !== 'pinned') {
    return { ok: false, error: 'Đặt giữ này không thể huỷ' };
  }

  const wasPinned = r.status === 'pinned';

  await db
    .update(reservations)
    .set({ status: 'cancelled', cancelledAt: new Date(), cancelReason: 'user' })
    .where(eq(reservations.id, reservationId));

  await db.insert(activities).values({
    actorId: session.user.id,
    action: 'reservation.cancelled',
    entityType: 'reservation',
    entityId: reservationId,
  });

  if (wasPinned) {
    await promoteNextReservation(r.bookId);
  }

  revalidatePath('/books');
  revalidatePath(`/books/${r.bookId}`);
  revalidatePath('/borrows');
  return { ok: true, message: 'Đã huỷ đặt giữ' };
}

export async function confirmReservationAction(reservationId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: 'Cần đăng nhập' };

  const [r] = await db.select().from(reservations).where(eq(reservations.id, reservationId)).limit(1);
  if (!r) return { ok: false, error: 'Không tìm thấy đặt giữ' };
  if (r.userId !== session.user.id) return { ok: false, error: 'Bạn không có quyền xác nhận đặt giữ này' };
  if (r.status !== 'pinned') {
    return { ok: false, error: 'Chỉ có thể xác nhận khi đặt giữ đã đến lượt' };
  }
  if (!r.expiresAt || r.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: 'Đặt giữ đã hết hạn xác nhận' };
  }

  const dueAt = new Date(Date.now() + BORROW_DAYS * 24 * 60 * 60 * 1000);

  const [borrow] = await db
    .insert(borrows)
    .values({
      userId: r.userId,
      bookId: r.bookId,
      status: 'active',
      approvedAt: new Date(),
      dueAt,
    })
    .returning();

  await db
    .update(reservations)
    .set({ status: 'fulfilled', fulfilledBorrowId: borrow.id })
    .where(eq(reservations.id, reservationId));

  await db.insert(activities).values({
    actorId: session.user.id,
    action: 'reservation.fulfilled',
    entityType: 'reservation',
    entityId: reservationId,
  });

  revalidatePath('/borrows');
  revalidatePath('/books');
  revalidatePath(`/books/${r.bookId}`);
  revalidatePath('/dashboard');
  return { ok: true, message: 'Đã xác nhận mượn — hạn trả ' + dueAt.toLocaleDateString('vi-VN') };
}

export async function librarianCancelReservationAction(reservationId: string): Promise<ActionResult> {
  const session = await auth();
  if (!canApproveBorrows(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const [r] = await db.select().from(reservations).where(eq(reservations.id, reservationId)).limit(1);
  if (!r) return { ok: false, error: 'Không tìm thấy đặt giữ' };
  if (r.status !== 'waiting' && r.status !== 'pinned') {
    return { ok: false, error: 'Đặt giữ này không còn hoạt động' };
  }

  const wasPinned = r.status === 'pinned';

  await db
    .update(reservations)
    .set({ status: 'cancelled', cancelledAt: new Date(), cancelReason: 'librarian' })
    .where(eq(reservations.id, reservationId));

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'reservation.cancelled_by_librarian',
    entityType: 'reservation',
    entityId: reservationId,
  });

  // Notify reserver they were cancelled
  const [reserver] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, r.userId))
    .limit(1);
  const [book] = await db.select({ title: books.title }).from(books).where(eq(books.id, r.bookId)).limit(1);
  if (reserver && book) {
    void sendEmail({
      ...renderReservationExpired({ memberName: reserver.name, bookTitle: book.title }),
      to: reserver.email,
      template: 'reservation.expired',
      entityType: 'reservation',
      entityId: reservationId,
    });
  }

  if (wasPinned) {
    await promoteNextReservation(r.bookId);
  }

  revalidatePath('/borrows');
  revalidatePath(`/books/${r.bookId}`);
  return { ok: true, message: 'Đã huỷ đặt giữ' };
}
