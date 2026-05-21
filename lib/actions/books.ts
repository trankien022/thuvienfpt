'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, activities, reservations, users } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';
import { sendEmail } from '@/lib/email/send';
import { renderReservationCancelledByDelete } from '@/lib/email/templates';

const bookSchema = z.object({
  title: z.string().min(1, 'Vui lòng nhập tên sách').max(200),
  author: z.string().min(1, 'Vui lòng nhập tác giả').max(200),
  isbn: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  coverUrl: z.string().url('URL ảnh không hợp lệ').optional().or(z.literal('')).nullable(),
  description: z.string().optional().nullable(),
  publishedYear: z.coerce.number().int().min(0).max(3000).optional().nullable(),
  publisher: z.string().max(100).optional().nullable(),
  shelf: z.string().max(50).optional().nullable(),
  code: z.string().max(100).optional().nullable(),
  totalCopies: z.coerce.number().int().min(1, 'Số bản tối thiểu là 1').max(9999),
});

export type ActionResult =
  | { ok: true; id?: string; message?: string }
  | { ok: false; error: string };

function parse(formData: FormData) {
  const raw = {
    title: formData.get('title')?.toString() ?? '',
    author: formData.get('author')?.toString() ?? '',
    isbn: formData.get('isbn')?.toString() || null,
    categoryId: formData.get('categoryId')?.toString() || null,
    coverUrl: formData.get('coverUrl')?.toString() || null,
    description: formData.get('description')?.toString() || null,
    publishedYear: formData.get('publishedYear')?.toString() || null,
    publisher: formData.get('publisher')?.toString() || null,
    shelf: formData.get('shelf')?.toString() || null,
    code: formData.get('code')?.toString() || null,
    totalCopies: formData.get('totalCopies')?.toString() || '1',
  };
  return bookSchema.safeParse(raw);
}

export async function createBookAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!canManageBooks(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const parsed = parse(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  const data = parsed.data;

  const [created] = await db
    .insert(books)
    .values({
      title: data.title.trim(),
      author: data.author.trim(),
      isbn: data.isbn || null,
      categoryId: data.categoryId || null,
      coverUrl: data.coverUrl || null,
      description: data.description || null,
      publishedYear: data.publishedYear || null,
      publisher: data.publisher?.trim() || null,
      shelf: data.shelf?.trim() || null,
      code: data.code?.trim() || null,
      totalCopies: data.totalCopies,
      availableCopies: data.totalCopies,
    })
    .returning();

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'book.created',
    entityType: 'book',
    entityId: created.id,
    metadata: JSON.stringify({ title: created.title }),
  });

  revalidatePath('/books');
  revalidatePath('/dashboard');
  return { ok: true, id: created.id, message: 'Đã thêm sách' };
}

export async function updateBookAction(id: string, formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!canManageBooks(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const parsed = parse(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  const data = parsed.data;

  const [existing] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  if (!existing) return { ok: false, error: 'Không tìm thấy sách' };

  const borrowed = existing.totalCopies - existing.availableCopies;
  const newTotal = data.totalCopies;
  const newAvailable = Math.max(0, newTotal - borrowed);

  await db
    .update(books)
    .set({
      title: data.title.trim(),
      author: data.author.trim(),
      isbn: data.isbn || null,
      categoryId: data.categoryId || null,
      coverUrl: data.coverUrl || null,
      description: data.description || null,
      publishedYear: data.publishedYear || null,
      publisher: data.publisher?.trim() || null,
      shelf: data.shelf?.trim() || null,
      code: data.code?.trim() || null,
      totalCopies: newTotal,
      availableCopies: newAvailable,
    })
    .where(eq(books.id, id));

  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'book.updated',
    entityType: 'book',
    entityId: id,
    metadata: JSON.stringify({ title: data.title.trim() }),
  });

  revalidatePath('/books');
  revalidatePath(`/books/${id}`);
  revalidatePath('/dashboard');
  return { ok: true, id, message: 'Đã cập nhật sách' };
}

export async function deleteBookAction(id: string): Promise<ActionResult> {
  const session = await auth();
  if (!canManageBooks(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const [existing] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  if (!existing) return { ok: false, error: 'Không tìm thấy sách' };

  // Notify reservers BEFORE delete (cascade will wipe rows)
  const affected = await db
    .select({
      id: reservations.id,
      memberName: users.name,
      memberEmail: users.email,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .where(and(eq(reservations.bookId, id), inArray(reservations.status, ['waiting', 'pinned'])));

  await db.delete(books).where(eq(books.id, id));
  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'book.deleted',
    entityType: 'book',
    entityId: id,
    metadata: JSON.stringify({ title: existing.title }),
  });

  for (const r of affected) {
    void sendEmail({
      ...renderReservationCancelledByDelete({
        memberName: r.memberName,
        bookTitle: existing.title,
      }),
      to: r.memberEmail,
      template: 'reservation.cancelled_book_deleted',
      entityType: 'reservation',
      entityId: r.id,
    });
  }

  revalidatePath('/books');
  revalidatePath('/dashboard');
  return { ok: true, message: 'Đã xoá sách' };
}
