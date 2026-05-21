import bcrypt from 'bcryptjs';
import { db } from './index';
import { users, categories, books, activities, borrows, reservations } from './schema';
import { sql, eq } from 'drizzle-orm';

export async function seedDatabase() {
  // Wipe (idempotent reset)
  await db.delete(activities);
  await db.delete(reservations);
  await db.delete(borrows);
  await db.delete(books);
  await db.delete(categories);
  await db.delete(users);

  const passwordHash = await bcrypt.hash('password123', 10);

  // Users
  const [admin] = await db
    .insert(users)
    .values({
      name: 'Nguyễn Quản Trị',
      email: 'admin@fpt.edu.vn',
      passwordHash,
      role: 'admin',
    })
    .returning();

  const [librarian] = await db
    .insert(users)
    .values({
      name: 'Trần Thị Thư',
      email: 'librarian@fpt.edu.vn',
      passwordHash,
      role: 'librarian',
    })
    .returning();

  const memberRows = await db
    .insert(users)
    .values([
      { name: 'Lê Minh Anh', email: 'minhanh@fpt.edu.vn', passwordHash, role: 'member' },
      { name: 'Phạm Quốc Bảo', email: 'quocbao@fpt.edu.vn', passwordHash, role: 'member' },
      { name: 'Hoàng Diệu Linh', email: 'dieulinh@fpt.edu.vn', passwordHash, role: 'member' },
      { name: 'Vũ Thanh Tùng', email: 'thanhtung@fpt.edu.vn', passwordHash, role: 'member' },
      { name: 'Đặng Thu Hà', email: 'thuha@fpt.edu.vn', passwordHash, role: 'member' },
    ])
    .returning();

  // Categories
  const cats = await db
    .insert(categories)
    .values([
      { name: 'Lập trình', slug: 'lap-trinh' },
      { name: 'Khoa học máy tính', slug: 'khoa-hoc-may-tinh' },
      { name: 'Văn học', slug: 'van-hoc' },
      { name: 'Kinh tế', slug: 'kinh-te' },
      { name: 'Tâm lý', slug: 'tam-ly' },
      { name: 'Lịch sử', slug: 'lich-su' },
    ])
    .returning();

  const catBy = (slug: string) => cats.find((c) => c.slug === slug)!.id;

  // Books — covers from openlibrary covers; safe public placeholders
  const cover = (id: string) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;

  await db.insert(books).values([
    {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('8855128'),
      description: 'Bộ quy tắc vàng giúp lập trình viên viết code sạch, dễ đọc, dễ bảo trì.',
      publishedYear: 2008,
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt, David Thomas',
      isbn: '9780201616224',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('11020356'),
      description: 'Cuốn sách kinh điển về tư duy thực dụng trong nghề lập trình.',
      publishedYear: 1999,
      totalCopies: 2,
      availableCopies: 2,
    },
    {
      title: 'Refactoring',
      author: 'Martin Fowler',
      isbn: '9780134757599',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('12645114'),
      description: 'Cải tiến cấu trúc code hiện có mà không thay đổi hành vi.',
      publishedYear: 2018,
      totalCopies: 2,
      availableCopies: 1,
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '9781449373320',
      categoryId: catBy('khoa-hoc-may-tinh'),
      coverUrl: cover('8410128'),
      description: 'Sách nền tảng về hệ thống dữ liệu phân tán.',
      publishedYear: 2017,
      totalCopies: 2,
      availableCopies: 2,
    },
    {
      title: 'Introduction to Algorithms',
      author: 'CLRS',
      isbn: '9780262033848',
      categoryId: catBy('khoa-hoc-may-tinh'),
      coverUrl: cover('8231432'),
      description: 'Cuốn sách giáo khoa kinh điển về thuật toán.',
      publishedYear: 2009,
      totalCopies: 4,
      availableCopies: 4,
    },
    {
      title: 'Computer Networking: A Top-Down Approach',
      author: 'James Kurose, Keith Ross',
      isbn: '9780133594140',
      categoryId: catBy('khoa-hoc-may-tinh'),
      coverUrl: cover('10520535'),
      description: 'Tiếp cận mạng máy tính từ tầng ứng dụng xuống.',
      publishedYear: 2016,
      totalCopies: 2,
      availableCopies: 0,
    },
    {
      title: 'Số đỏ',
      author: 'Vũ Trọng Phụng',
      categoryId: catBy('van-hoc'),
      coverUrl: cover('14625765'),
      description: 'Tiểu thuyết trào phúng nổi tiếng của văn học Việt Nam.',
      publishedYear: 1936,
      totalCopies: 5,
      availableCopies: 5,
    },
    {
      title: 'Tắt đèn',
      author: 'Ngô Tất Tố',
      categoryId: catBy('van-hoc'),
      coverUrl: cover('14625764'),
      description: 'Tác phẩm hiện thực phê phán xã hội phong kiến nửa thực dân.',
      publishedYear: 1939,
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Nhà giả kim',
      author: 'Paulo Coelho',
      categoryId: catBy('van-hoc'),
      coverUrl: cover('8231996'),
      description: 'Hành trình đi tìm kho báu và bản ngã của chàng chăn cừu Santiago.',
      publishedYear: 1988,
      totalCopies: 4,
      availableCopies: 2,
    },
    {
      title: 'Tư duy nhanh và chậm',
      author: 'Daniel Kahneman',
      isbn: '9780374533557',
      categoryId: catBy('tam-ly'),
      coverUrl: cover('8231432'),
      description: 'Hai hệ thống tư duy chi phối quyết định của chúng ta.',
      publishedYear: 2011,
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Đắc nhân tâm',
      author: 'Dale Carnegie',
      categoryId: catBy('tam-ly'),
      coverUrl: cover('14625766'),
      description: 'Nghệ thuật đối nhân xử thế kinh điển.',
      publishedYear: 1936,
      totalCopies: 5,
      availableCopies: 4,
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '9780735211292',
      categoryId: catBy('tam-ly'),
      coverUrl: cover('10522141'),
      description: 'Thay đổi nhỏ, kết quả lớn — sức mạnh của thói quen.',
      publishedYear: 2018,
      totalCopies: 3,
      availableCopies: 1,
    },
    {
      title: 'Sapiens: Lược sử loài người',
      author: 'Yuval Noah Harari',
      isbn: '9780062316097',
      categoryId: catBy('lich-su'),
      coverUrl: cover('8406786'),
      description: 'Hành trình tiến hoá của Homo sapiens qua hàng nghìn năm.',
      publishedYear: 2011,
      totalCopies: 4,
      availableCopies: 4,
    },
    {
      title: 'Lược sử thời gian',
      author: 'Stephen Hawking',
      categoryId: catBy('khoa-hoc-may-tinh'),
      coverUrl: cover('8231432'),
      description: 'Vũ trụ học cho người không chuyên.',
      publishedYear: 1988,
      totalCopies: 2,
      availableCopies: 2,
    },
    {
      title: 'Nguyên lý Marketing',
      author: 'Philip Kotler',
      categoryId: catBy('kinh-te'),
      coverUrl: cover('8231432'),
      description: 'Bộ giáo trình marketing được sử dụng rộng rãi nhất thế giới.',
      publishedYear: 2017,
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Khởi nghiệp tinh gọn',
      author: 'Eric Ries',
      categoryId: catBy('kinh-te'),
      coverUrl: cover('8231432'),
      description: 'Phương pháp Lean Startup cho doanh nghiệp thời đại số.',
      publishedYear: 2011,
      totalCopies: 2,
      availableCopies: 0,
    },
    {
      title: 'Zero to One',
      author: 'Peter Thiel',
      categoryId: catBy('kinh-te'),
      coverUrl: cover('8231432'),
      description: 'Lời khuyên về khởi nghiệp và đổi mới từ Peter Thiel.',
      publishedYear: 2014,
      totalCopies: 3,
      availableCopies: 2,
    },
    {
      title: 'You Don\'t Know JS Yet',
      author: 'Kyle Simpson',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('8231432'),
      description: 'Đào sâu các khái niệm cốt lõi của JavaScript.',
      publishedYear: 2020,
      totalCopies: 2,
      availableCopies: 2,
    },
    {
      title: 'Eloquent JavaScript',
      author: 'Marijn Haverbeke',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('8231432'),
      description: 'JavaScript từ cơ bản đến nâng cao theo phong cách văn học.',
      publishedYear: 2018,
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Cracking the Coding Interview',
      author: 'Gayle Laakmann McDowell',
      categoryId: catBy('lap-trinh'),
      coverUrl: cover('8231432'),
      description: '189 bài toán phỏng vấn lập trình.',
      publishedYear: 2015,
      totalCopies: 4,
      availableCopies: 3,
    },
  ]);

  // Seed activities
  await db.insert(activities).values([
    {
      actorId: librarian.id,
      action: 'book.created',
      entityType: 'book',
      metadata: JSON.stringify({ title: 'Clean Code' }),
    },
    {
      actorId: admin.id,
      action: 'member.joined',
      entityType: 'user',
      metadata: JSON.stringify({ name: memberRows[0].name }),
    },
  ]);

  // ── Test fixtures ──────────────────────────────────────────────────────
  // Provide enough state for TestSprite scenarios:
  //   • a pending borrow request from minhanh (TC005, TC025)
  //   • an active borrow for minhanh near the renewal window (TC007, TC008, TC010)
  //   • a returned borrow in history (TC009)
  //   • a pinned reservation for minhanh on an out-of-stock book (TC014, TC021, TC024)
  //   • a queued waiting reservation behind another member (TC018)
  const minhanh = memberRows.find((m) => m.email === 'minhanh@fpt.edu.vn')!;
  const quocbao = memberRows.find((m) => m.email === 'quocbao@fpt.edu.vn')!;
  const dieulinh = memberRows.find((m) => m.email === 'dieulinh@fpt.edu.vn')!;
  const thanhtung = memberRows.find((m) => m.email === 'thanhtung@fpt.edu.vn')!;
  const thuha = memberRows.find((m) => m.email === 'thuha@fpt.edu.vn')!;

  const allBooks = await db.select().from(books);
  const findBook = (title: string) => allBooks.find((b) => b.title === title)!;

  const refactoring = findBook('Refactoring');
  const atomicHabits = findBook('Atomic Habits');
  const cleanCode = findBook('Clean Code');
  const networking = findBook('Computer Networking: A Top-Down Approach');
  const leanStartup = findBook('Khởi nghiệp tinh gọn');
  const nhaGiaKim = findBook('Nhà giả kim');

  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();

  // 1) Pending borrow request from minhanh on Clean Code (librarian can approve/reject)
  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: cleanCode.id,
    status: 'pending',
    requestedAt: new Date(now - 1 * DAY),
  });

  // 2) Pending borrow request from quocbao on Atomic Habits — gives librarian a 2nd row
  await db.insert(borrows).values({
    userId: quocbao.id,
    bookId: atomicHabits.id,
    status: 'pending',
    requestedAt: new Date(now - 2 * DAY),
  });

  // 2b) Extra pending borrows so parallel test runs always have approve/reject candidates
  await db.insert(borrows).values([
    {
      userId: thanhtung.id,
      bookId: findBook('Eloquent JavaScript').id,
      status: 'pending',
      requestedAt: new Date(now - 6 * 60 * 60 * 1000),
    },
    {
      userId: thuha.id,
      bookId: findBook('Sapiens: Lược sử loài người').id,
      status: 'pending',
      requestedAt: new Date(now - 4 * 60 * 60 * 1000),
    },
    {
      userId: dieulinh.id,
      bookId: findBook('Zero to One').id,
      status: 'pending',
      requestedAt: new Date(now - 8 * 60 * 60 * 1000),
    },
    {
      userId: thanhtung.id,
      bookId: findBook('You Don\'t Know JS Yet').id,
      status: 'pending',
      requestedAt: new Date(now - 3 * 60 * 60 * 1000),
    },
  ]);

  // 3) Active borrow for minhanh on Refactoring with due date inside renewal window (3 days)
  await db.insert(borrows).values({
    userId: minhanh.id,
    bookId: refactoring.id,
    librarianId: librarian.id,
    status: 'active',
    requestedAt: new Date(now - 12 * DAY),
    approvedAt: new Date(now - 11 * DAY),
    dueAt: new Date(now + 3 * DAY),
  });
  // Decrement availableCopies for the active borrow above
  await db
    .update(books)
    .set({ availableCopies: sql`${books.availableCopies} - 1` })
    .where(eq(books.id, refactoring.id));

  // 4) Active borrow for minhanh on Nhà giả kim, recently approved (TC008, TC010)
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

  // 5) Returned borrow in history for minhanh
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

  // 6) Pinned reservation for minhanh on Computer Networking (held copy)
  //    The book has availableCopies=0 already; we model the pin as if a copy was just freed.
  //    Here we keep availableCopies=0 (the held-for-minhanh copy) which matches the runtick
  //    pinFreeWaiters invariant.
  await db.insert(reservations).values({
    userId: minhanh.id,
    bookId: networking.id,
    status: 'pinned',
    position: 1,
    pinnedAt: new Date(now - 6 * 60 * 60 * 1000),
    expiresAt: new Date(now + 42 * 60 * 60 * 1000), // ~42h remaining of 48h window
  });

  // 7) Waiting reservation for quocbao behind minhanh on Computer Networking
  await db.insert(reservations).values({
    userId: quocbao.id,
    bookId: networking.id,
    status: 'waiting',
    position: 2,
  });

  // 8) Waiting reservation for dieulinh ahead of others on Khởi nghiệp tinh gọn (out-of-stock book)
  //    Lets a member test "place reservation + see queue position" by reserving the same book.
  await db.insert(reservations).values({
    userId: dieulinh.id,
    bookId: leanStartup.id,
    status: 'waiting',
    position: 1,
  });

  // Activity log entries so the dashboard activity feed has content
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
    {
      actorId: minhanh.id,
      action: 'reservation.created',
      entityType: 'reservation',
      metadata: JSON.stringify({ title: networking.title, position: 1 }),
      createdAt: new Date(now - 7 * 60 * 60 * 1000),
    },
    {
      actorId: librarian.id,
      action: 'borrow.returned',
      entityType: 'borrow',
      metadata: JSON.stringify({ title: atomicHabits.title, member: minhanh.name }),
      createdAt: new Date(now - 14 * DAY),
    },
  ]);

  // Counts
  const [count] = await db
    .select({ c: sql<number>`count(*)` })
    .from(books);
  return { books: Number(count.c), users: memberRows.length + 2 };
}

async function main() {
  console.log('🌱 Seeding database...');
  const { books: bookCount, users: userCount } = await seedDatabase();
  console.log(`✅ Seeded ${bookCount} books, ${userCount} users.`);
  console.log('\n🔑 Đăng nhập với:');
  console.log('   admin@fpt.edu.vn / password123');
  console.log('   librarian@fpt.edu.vn / password123');
  console.log('   minhanh@fpt.edu.vn / password123 (member)');
  process.exit(0);
}

if (process.argv[1]?.includes('seed')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
