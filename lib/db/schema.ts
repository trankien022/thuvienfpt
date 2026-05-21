import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['admin', 'librarian', 'member'] })
      .notNull()
      .default('member'),
    avatarUrl: text('avatar_url'),
    disabled: integer('disabled', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    emailIdx: index('users_email_idx').on(t.email),
    roleIdx: index('users_role_idx').on(t.role),
  }),
);

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
});

export const books = sqliteTable(
  'books',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    title: text('title').notNull(),
    author: text('author').notNull(),
    isbn: text('isbn'),
    categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
    coverUrl: text('cover_url'),
    description: text('description'),
    publishedYear: integer('published_year'),
    publisher: text('publisher'),
    shelf: text('shelf'),
    code: text('code'),
    totalCopies: integer('total_copies').notNull().default(1),
    availableCopies: integer('available_copies').notNull().default(1),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    titleIdx: index('books_title_idx').on(t.title),
    authorIdx: index('books_author_idx').on(t.author),
    categoryIdx: index('books_category_idx').on(t.categoryId),
  }),
);

export const borrows = sqliteTable(
  'borrows',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookId: text('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    librarianId: text('librarian_id').references(() => users.id, { onDelete: 'set null' }),
    status: text('status', {
      enum: ['pending', 'active', 'returned', 'overdue', 'rejected'],
    })
      .notNull()
      .default('pending'),
    requestedAt: integer('requested_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
    approvedAt: integer('approved_at', { mode: 'timestamp' }),
    dueAt: integer('due_at', { mode: 'timestamp' }),
    returnedAt: integer('returned_at', { mode: 'timestamp' }),
    note: text('note'),
    notifiedAt: text('notified_at'),
    renewalCount: integer('renewal_count').notNull().default(0),
  },
  (t) => ({
    userIdx: index('borrows_user_idx').on(t.userId),
    bookIdx: index('borrows_book_idx').on(t.bookId),
    statusIdx: index('borrows_status_idx').on(t.status),
    dueIdx: index('borrows_due_idx').on(t.dueAt),
  }),
);

export const activities = sqliteTable(
  'activities',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    actorId: text('actor_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    metadata: text('metadata'),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    createdIdx: index('activities_created_idx').on(t.createdAt),
    actorIdx: index('activities_actor_idx').on(t.actorId),
  }),
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;
export type Borrow = typeof borrows.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Role = 'admin' | 'librarian' | 'member';
export type BorrowStatus = 'pending' | 'active' | 'returned' | 'overdue' | 'rejected';

export const reservations = sqliteTable(
  'reservations',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookId: text('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    status: text('status', {
      enum: ['waiting', 'pinned', 'fulfilled', 'expired', 'cancelled'],
    })
      .notNull()
      .default('waiting'),
    position: integer('position').notNull().default(0),
    pinnedAt: integer('pinned_at', { mode: 'timestamp' }),
    expiresAt: integer('expires_at', { mode: 'timestamp' }),
    fulfilledBorrowId: text('fulfilled_borrow_id').references(() => borrows.id, {
      onDelete: 'set null',
    }),
    cancelledAt: integer('cancelled_at', { mode: 'timestamp' }),
    cancelReason: text('cancel_reason'),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    bookStatusIdx: index('reservations_book_status_idx').on(t.bookId, t.status),
    userStatusIdx: index('reservations_user_status_idx').on(t.userId, t.status),
    activeUniqIdx: uniqueIndex('reservations_active_uniq')
      .on(t.userId, t.bookId)
      .where(sql`status in ('waiting','pinned')`),
  }),
);

export const emailLog = sqliteTable(
  'email_log',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    toEmail: text('to_email').notNull(),
    template: text('template').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    sentDay: text('sent_day').notNull(),
    status: text('status', { enum: ['sent', 'failed', 'skipped'] })
      .notNull()
      .default('sent'),
    providerId: text('provider_id'),
    error: text('error'),
    sentAt: integer('sent_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    sentAtIdx: index('email_log_sent_at_idx').on(t.sentAt),
    dedupIdx: uniqueIndex('email_log_dedup_uniq').on(t.template, t.entityId, t.sentDay),
  }),
);

export const systemState = sqliteTable('system_state', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type Reservation = typeof reservations.$inferSelect;
export type NewReservation = typeof reservations.$inferInsert;
export type ReservationStatus = 'waiting' | 'pinned' | 'fulfilled' | 'expired' | 'cancelled';
export type EmailLog = typeof emailLog.$inferSelect;
export type EmailStatus = 'sent' | 'failed' | 'skipped';
export type EmailTemplate =
  | 'borrow.due_soon'
  | 'borrow.due_today'
  | 'borrow.overdue_3'
  | 'borrow.overdue_6'
  | 'borrow.overdue_9'
  | 'borrow.requested_to_librarian'
  | 'borrow.renewed'
  | 'reservation.pinned'
  | 'reservation.expired'
  | 'reservation.cancelled_book_deleted';
