import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, borrows, reservations, users } from '@/lib/db/schema';
import { sendEmail } from '@/lib/email/send';
import { renderReservationPinned } from '@/lib/email/templates';

const PIN_HOURS = 48;

/**
 * Pin head-of-queue reservation for a book if any waiter exists.
 * Used by both `returnBorrowAction` and `runTick`.
 * Returns true if a reservation was pinned (caller must NOT release the freed copy publicly).
 */
export async function promoteNextReservation(bookId: string): Promise<boolean> {
  const [head] = await db
    .select()
    .from(reservations)
    .where(and(eq(reservations.bookId, bookId), eq(reservations.status, 'waiting')))
    .orderBy(asc(reservations.position), asc(reservations.createdAt))
    .limit(1);
  if (!head) return false;

  const expiresAt = new Date(Date.now() + PIN_HOURS * 60 * 60 * 1000);
  await db
    .update(reservations)
    .set({ status: 'pinned', pinnedAt: new Date(), expiresAt })
    .where(eq(reservations.id, head.id));

  const [reserver] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, head.userId))
    .limit(1);
  const [book] = await db
    .select({ title: books.title })
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (reserver && book) {
    void sendEmail({
      ...renderReservationPinned({
        memberName: reserver.name,
        bookTitle: book.title,
        reservationId: head.id,
        expiresAt,
      }),
      to: reserver.email,
      template: 'reservation.pinned',
      entityType: 'reservation',
      entityId: head.id,
    });
  }

  return true;
}
