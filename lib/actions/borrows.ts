'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { borrows, books, activities, users, reservations } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canApproveBorrows, canBorrow, canRenewBorrow } from '@/lib/permissions';
import { sendEmail } from '@/lib/email/send';
import {
  renderBorrowRequestedToLibrarian,
  renderBorrowRenewed,
} from '@/lib/email/templates';
import { promoteNextReservation } from '@/lib/jobs/promote-next';
import { RENEWAL_DAYS, RENEWAL_REASON_TEXT } from '@/lib/constants/borrow';

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const BORROW_DAYS = 14;

export async function requestBorrowAction(bookId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || !canBorrow(session.user)) {
    return { ok: false, error: 'Bạn cần đăng nhập để mượn sách' };
  }
  const userId = session.user.id;

  const [book] = await db.select().from(books).where(eq(books.id, bookId)).limit(1);
  if (!book) return { ok: false, error: 'Không tìm thấy sách' };
  if (book.availableCopies <= 0) return { ok: false, error: 'Sách đã hết, vui lòng quay lại sau' };

  const existing = await db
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
  if (existing.length > 0) {
    return { ok: false, error: 'Bạn đã có yêu cầu mượn cho cuốn sách này' };
  }

  await db.insert(borrows).values({ userId, bookId, status: 'pending' });
  await db.insert(activities).values({
    actorId: userId,
    action: 'borrow.requested',
    entityType: 'book',
    entityId: bookId,
    metadata: JSON.stringify({ title: book.title }),
  });

  // Notify librarians + admins (fire-and-forget)
  void (async () => {
    const recipients = await db
      .select({ email: users.email })
      .from(users)
      .where(and(inArray(users.role, ['librarian', 'admin']), eq(users.disabled, false)));
    const emails = recipients.map((r) => r.email).filter(Boolean);
    if (emails.length === 0) return;
    const rendered = renderBorrowRequestedToLibrarian({
      bookTitle: book.title,
      memberName: session.user.name ?? session.user.email ?? 'Một độc giả',
      bookId,
    });
    for (const to of emails) {
      void sendEmail({
        ...rendered,
        to,
        template: 'borrow.requested_to_librarian',
        entityType: 'borrow',
        entityId: bookId,
      });
    }
  })();

  revalidatePath('/books');
  revalidatePath(`/books/${bookId}`);
  revalidatePath('/borrows');
  revalidatePath('/dashboard');
  return { ok: true, message: 'Yêu cầu mượn đã được gửi đến thủ thư' };
}

export async function approveBorrowAction(borrowId: string): Promise<ActionResult> {
  const session = await auth();
  if (!canApproveBorrows(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const [b] = await db.select().from(borrows).where(eq(borrows.id, borrowId)).limit(1);
  if (!b) return { ok: false, error: 'Không tìm thấy yêu cầu' };
  if (b.status !== 'pending') {
    return {
      ok: false,
      error: 'Yêu cầu này đã được xử lý — vui lòng tải lại trang để xem trạng thái mới',
    };
  }

  const [book] = await db.select().from(books).where(eq(books.id, b.bookId)).limit(1);
  if (!book || book.availableCopies <= 0) return { ok: false, error: 'Sách đã hết' };

  const dueAt = new Date(Date.now() + BORROW_DAYS * 24 * 60 * 60 * 1000);

  await db
    .update(borrows)
    .set({
      status: 'active',
      librarianId: session!.user.id,
      approvedAt: new Date(),
      dueAt,
    })
    .where(eq(borrows.id, borrowId));

  await db
    .update(books)
    .set({ availableCopies: sql`${books.availableCopies} - 1` })
    .where(eq(books.id, b.bookId));

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'borrow.approved',
    entityType: 'borrow',
    entityId: borrowId,
    metadata: JSON.stringify({ title: book.title }),
  });

  revalidatePath('/borrows');
  revalidatePath('/books');
  revalidatePath(`/books/${b.bookId}`);
  revalidatePath('/dashboard');
  return { ok: true, message: 'Đã duyệt yêu cầu mượn' };
}

export async function rejectBorrowAction(borrowId: string): Promise<ActionResult> {
  const session = await auth();
  if (!canApproveBorrows(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const [b] = await db.select().from(borrows).where(eq(borrows.id, borrowId)).limit(1);
  if (!b) return { ok: false, error: 'Không tìm thấy yêu cầu' };
  if (b.status !== 'pending') {
    return {
      ok: false,
      error: 'Yêu cầu này đã được xử lý — vui lòng tải lại trang để xem trạng thái mới',
    };
  }

  await db
    .update(borrows)
    .set({ status: 'rejected', librarianId: session!.user.id })
    .where(eq(borrows.id, borrowId));

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'borrow.rejected',
    entityType: 'borrow',
    entityId: borrowId,
  });

  revalidatePath('/borrows');
  revalidatePath('/dashboard');
  return { ok: true, message: 'Đã từ chối yêu cầu' };
}

export async function returnBorrowAction(borrowId: string): Promise<ActionResult> {
  const session = await auth();
  if (!canApproveBorrows(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const [b] = await db.select().from(borrows).where(eq(borrows.id, borrowId)).limit(1);
  if (!b) return { ok: false, error: 'Không tìm thấy bản ghi' };
  if (b.status !== 'active' && b.status !== 'overdue') {
    return { ok: false, error: 'Chỉ có thể trả sách đang được mượn' };
  }

  await db
    .update(borrows)
    .set({ status: 'returned', returnedAt: new Date() })
    .where(eq(borrows.id, borrowId));

  await db
    .update(books)
    .set({ availableCopies: sql`min(${books.availableCopies} + 1, ${books.totalCopies})` })
    .where(eq(books.id, b.bookId));

  // If a reservation is waiting, pin it AND keep the freed copy held for them.
  const pinned = await promoteNextReservation(b.bookId);
  if (pinned) {
    await db
      .update(books)
      .set({ availableCopies: sql`max(${books.availableCopies} - 1, 0)` })
      .where(eq(books.id, b.bookId));
  }

  const [u] = await db.select({ name: users.name }).from(users).where(eq(users.id, b.userId)).limit(1);
  const [book] = await db.select({ title: books.title }).from(books).where(eq(books.id, b.bookId)).limit(1);

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'borrow.returned',
    entityType: 'borrow',
    entityId: borrowId,
    metadata: JSON.stringify({ title: book?.title, member: u?.name }),
  });

  revalidatePath('/borrows');
  revalidatePath('/books');
  revalidatePath(`/books/${b.bookId}`);
  revalidatePath('/dashboard');
  return { ok: true, message: 'Đã ghi nhận trả sách' };
}

export async function cancelBorrowAction(borrowId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: 'Cần đăng nhập' };

  const [b] = await db.select().from(borrows).where(eq(borrows.id, borrowId)).limit(1);
  if (!b) return { ok: false, error: 'Không tìm thấy yêu cầu' };
  if (b.userId !== session.user.id) return { ok: false, error: 'Bạn không có quyền hủy yêu cầu này' };
  if (b.status !== 'pending') return { ok: false, error: 'Chỉ có thể hủy yêu cầu chưa được duyệt' };

  await db.update(borrows).set({ status: 'rejected' }).where(eq(borrows.id, borrowId));
  revalidatePath('/borrows');
  return { ok: true, message: 'Đã hủy yêu cầu' };
}

export async function renewBorrowAction(borrowId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: 'Cần đăng nhập' };

  const [b] = await db.select().from(borrows).where(eq(borrows.id, borrowId)).limit(1);
  if (!b) return { ok: false, error: 'Không tìm thấy bản ghi mượn' };
  if (b.userId !== session.user.id) return { ok: false, error: 'Bạn không có quyền gia hạn' };

  const [{ waitingCount }] = await db
    .select({ waitingCount: sql<number>`count(*)` })
    .from(reservations)
    .where(and(eq(reservations.bookId, b.bookId), eq(reservations.status, 'waiting')));

  const eligibility = canRenewBorrow(b, Number(waitingCount) > 0);
  if (!eligibility.ok) {
    return { ok: false, error: RENEWAL_REASON_TEXT[eligibility.reason] };
  }

  const prevDueAt = b.dueAt!;
  const newDueAt = new Date(prevDueAt.getTime() + RENEWAL_DAYS * 24 * 60 * 60 * 1000);
  const newCount = b.renewalCount + 1;

  await db
    .update(borrows)
    .set({
      dueAt: newDueAt,
      renewalCount: newCount,
      notifiedAt: '{}',
    })
    .where(eq(borrows.id, borrowId));

  const [book] = await db
    .select({ title: books.title })
    .from(books)
    .where(eq(books.id, b.bookId))
    .limit(1);

  await db.insert(activities).values({
    actorId: session.user.id,
    action: 'borrow.renewed',
    entityType: 'borrow',
    entityId: borrowId,
    metadata: JSON.stringify({
      title: book?.title,
      from: prevDueAt.toISOString(),
      to: newDueAt.toISOString(),
    }),
  });

  if (book && session.user.email) {
    void sendEmail({
      ...renderBorrowRenewed({
        memberName: session.user.name ?? 'bạn',
        bookTitle: book.title,
        prevDueAt,
        newDueAt,
        renewalsLeft: Math.max(0, 2 - newCount),
      }),
      to: session.user.email,
      template: 'borrow.renewed',
      entityType: 'borrow',
      entityId: borrowId,
    });
  }

  revalidatePath('/borrows');
  revalidatePath('/dashboard');
  revalidatePath(`/books/${b.bookId}`);
  return {
    ok: true,
    message: `Đã gia hạn — hạn mới ${newDueAt.toLocaleDateString('vi-VN')}`,
  };
}
