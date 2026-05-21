import { eq, sql } from 'drizzle-orm';
import { db } from './index';
import {
  activities,
  books,
  borrows,
  emailLog,
  reservations,
  systemState,
  users,
} from './schema';

/**
 * Soft reseed: clears transactional data (borrows, reservations, activities,
 * email_log) and rebuilds the test fixtures referenced by TestSprite cases,
 * but keeps users / books / categories intact so JWT sessions and book IDs
 * remain valid across reseeds.
 */
export async function softReseed() {
  await db.delete(activities);
  await db.delete(reservations);
  await db.delete(borrows);
  await db.delete(emailLog);
  await db.delete(systemState);

  await db.update(books).set({ availableCopies: sql`${books.totalCopies}` });

  const allUsers = await db.select().from(users);
  const userByEmail = (email: string) => {
    const u = allUsers.find((x) => x.email === email);
    if (!u) throw new Error(`User not found: ${email}`);
    return u;
  };

  const allBooks = await db.select().from(books);
  const bookByTitle = (title: string) => {
    const b = allBooks.find((x) => x.title === title);
    if (!b) throw new Error(`Book not found: ${title}`);
    return b;
  };

  const admin = userByEmail('admin@fpt.edu.vn');
  const librarian = userByEmail('librarian@fpt.edu.vn');
  const minhanh = userByEmail('minhanh@fpt.edu.vn');
  const quocbao = userByEmail('quocbao@fpt.edu.vn');
  const dieulinh = userByEmail('dieulinh@fpt.edu.vn');
  const thanhtung = userByEmail('thanhtung@fpt.edu.vn');
  const thuha = userByEmail('thuha@fpt.edu.vn');

  await db.update(users).set({ role: 'admin' }).where(eq(users.id, admin.id));
  await db.update(users).set({ role: 'librarian' }).where(eq(users.id, librarian.id));
  await db.update(users).set({ role: 'member', disabled: false }).where(eq(users.id, minhanh.id));
  await db.update(users).set({ role: 'member', disabled: false }).where(eq(users.id, quocbao.id));
  await db.update(users).set({ role: 'member', disabled: false }).where(eq(users.id, dieulinh.id));
  await db.update(users).set({ role: 'member', disabled: false }).where(eq(users.id, thanhtung.id));
  await db.update(users).set({ role: 'member', disabled: false }).where(eq(users.id, thuha.id));

  const refactoring = bookByTitle('Refactoring');
  const atomicHabits = bookByTitle('Atomic Habits');
  const cleanCode = bookByTitle('Clean Code');
  const networking = bookByTitle('Computer Networking: A Top-Down Approach');
  const leanStartup = bookByTitle('Khởi nghiệp tinh gọn');
  const nhaGiaKim = bookByTitle('Nhà giả kim');

  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();

  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: cleanCode.id,
    status: 'pending',
    requestedAt: new Date(now - 1 * DAY),
  });

  await db.insert(borrows).values({
    userId: quocbao.id,
    bookId: atomicHabits.id,
    status: 'pending',
    requestedAt: new Date(now - 2 * DAY),
  });

  await db.insert(borrows).values([
    {
      userId: thanhtung.id,
      bookId: bookByTitle('Eloquent JavaScript').id,
      status: 'pending',
      requestedAt: new Date(now - 6 * 60 * 60 * 1000),
    },
    {
      userId: thuha.id,
      bookId: bookByTitle('Sapiens: Lược sử loài người').id,
      status: 'pending',
      requestedAt: new Date(now - 4 * 60 * 60 * 1000),
    },
    {
      userId: dieulinh.id,
      bookId: bookByTitle('Zero to One').id,
      status: 'pending',
      requestedAt: new Date(now - 8 * 60 * 60 * 1000),
    },
  ]);

  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: refactoring.id,
    librarianId: librarian.id,
    status: 'active',
    requestedAt: new Date(now - 12 * DAY),
    approvedAt: new Date(now - 11 * DAY),
    dueAt: new Date(now + 3 * DAY),
  });
  await db
    .update(books)
    .set({ availableCopies: sql`${books.availableCopies} - 1` })
    .where(eq(books.id, refactoring.id));

  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: nhaGiaKim.id,
    librarianId: librarian.id,
    status: 'active',
    requestedAt: new Date(now - 5 * DAY),
    approvedAt: new Date(now - 4 * DAY),
    dueAt: new Date(now + 10 * DAY),
  });
  await db
    .update(books)
    .set({ availableCopies: sql`${books.availableCopies} - 1` })
    .where(eq(books.id, nhaGiaKim.id));

  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: atomicHabits.id,
    librarianId: librarian.id,
    status: 'returned',
    requestedAt: new Date(now - 30 * DAY),
    approvedAt: new Date(now - 29 * DAY),
    dueAt: new Date(now - 15 * DAY),
    returnedAt: new Date(now - 14 * DAY),
  });

  await db.update(books).set({ availableCopies: 0 }).where(eq(books.id, networking.id));
  await db.update(books).set({ availableCopies: 0 }).where(eq(books.id, leanStartup.id));

  await db.insert(reservations).values({
    userId: minhanh.id,
    bookId: networking.id,
    status: 'pinned',
    position: 1,
    pinnedAt: new Date(now - 6 * 60 * 60 * 1000),
    expiresAt: new Date(now + 42 * 60 * 60 * 1000),
  });

  await db.insert(reservations).values({
    userId: quocbao.id,
    bookId: networking.id,
    status: 'waiting',
    position: 2,
  });

  await db.insert(reservations).values({
    userId: dieulinh.id,
    bookId: leanStartup.id,
    status: 'waiting',
    position: 1,
  });

  await db.insert(activities).values([
    {
      actorId: minhanh.id,
      action: 'borrow.requested',
      entityType: 'borrow',
      metadata: JSON.stringify({ title: cleanCode.title }),
      createdAt: new Date(now - 1 * DAY),
    },
    {
      actorId: librarian.id,
      action: 'borrow.approved',
      entityType: 'borrow',
      metadata: JSON.stringify({ title: refactoring.title, member: minhanh.name }),
      createdAt: new Date(now - 11 * DAY),
    },
  ]);

  return {
    users: allUsers.length,
    books: allBooks.length,
  };
}
