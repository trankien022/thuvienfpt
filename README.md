# Thư Viện FPT — SaaS Library Management

Hệ thống quản lý thư viện hiện đại được build từ design system trong `thuvienfpt.com-DESIGN.md`.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Drizzle ORM · SQLite · NextAuth v5 · Lucide · Sonner

## Modules

- **Catalog** — Tìm kiếm/lọc theo thể loại, trạng thái, phân trang
- **Borrow flow** — Member yêu cầu mượn → Librarian duyệt/từ chối → Trả sách (transaction-safe copy counts)
- **Members** — Admin phân quyền (admin/librarian/member), vô hiệu hoá tài khoản
- **Dashboard** — Stat cards, sách sắp quá hạn, hoạt động gần đây (riêng cho member và librarian)
- **Auth** — Email/password, role-based middleware, protected routes

## Quick start

```bash
npm install
cp .env.example .env       # đã có sẵn .env mẫu
npm run db:push            # tạo schema
npm run db:seed            # nạp 20 sách + 5 user demo (tự chain db:fts:setup)
npm run dev                # http://localhost:3000
```

> Nếu chỉ muốn rebuild FTS index (không seed lại): `npm run db:fts:setup`.

## Email & reservations

Hệ thống gửi email reminder (sách sắp/đã quá hạn) và pin reservation đầu hàng đợi qua một **tick runner** chạy ở đầu request `/dashboard` hoặc `/borrows`. Throttle 60s — không cần cron daemon.

| Env var | Mặc định | Mô tả |
|---|---|---|
| `EMAIL_PROVIDER` | `console` | `console` (log stdout) / `smtp` / `resend` |
| `EMAIL_FROM` | — | Bắt buộc với mọi provider khác `console` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | — | Khi `EMAIL_PROVIDER=smtp` |
| `RESEND_API_KEY` | — | Khi `EMAIL_PROVIDER=resend` |

Trong dev mode, mọi email được pretty-print ra terminal — không cần cấu hình thật. Truy cập `/admin/emails` (admin) để xem 50 entry gần nhất từ bảng `email_log`.

**Tick latency:** ~60s từ lần chạy gần nhất hoặc tới khi có request kế tiếp. Khi production traffic thấp và bạn cần đảm bảo email gửi đúng giờ, expose `runTick()` qua một API route và gọi từ Vercel Cron / external scheduler.

## Renewal (gia hạn mượn)

Member tự gia hạn được borrow `active` của mình tới mức tối đa **2 lần**, mỗi lần **+14 ngày**, và chỉ trong **5 ngày cuối trước hạn**. Renewal bị từ chối nếu có reservation `waiting` cho cùng cuốn — luôn ưu tiên hàng đợi.

Constants trong `lib/constants/borrow.ts`:
- `MAX_RENEWALS = 2`
- `RENEWAL_DAYS = 14`
- `RENEWAL_WINDOW_DAYS = 5`

Sửa file đó là đủ để tinh chỉnh policy — không cần đổi UI hay action.

## Tài khoản demo

| Email | Password | Vai trò |
|---|---|---|
| `admin@fpt.edu.vn` | `password123` | Quản trị viên |
| `librarian@fpt.edu.vn` | `password123` | Thủ thư |
| `minhanh@fpt.edu.vn` | `password123` | Độc giả |
| `quocbao@fpt.edu.vn` | `password123` | Độc giả |
| `dieulinh@fpt.edu.vn` | `password123` | Độc giả |

## Cấu trúc

```
app/
  (auth)/login, register      # Public
  (app)/dashboard, books, borrows, members, admin/books   # Protected
  api/auth/[...nextauth]
components/
  ui/         # Button, Input, Badge, Pagination
  app/        # Navbar, Sidebar, BookCard, BookFilters, BorrowAction, ...
lib/
  auth.ts     # NextAuth v5 config
  permissions.ts
  db/         # schema.ts, index.ts (libsql), seed.ts
  actions/    # auth, books, borrows, members
middleware.ts # Route + role guard
tailwind.config.ts  # 1:1 design tokens
```

## Scripts

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run db:push` | Sync schema → SQLite |
| `npm run db:seed` | Reset & nạp dữ liệu mẫu |
| `npm run db:studio` | Drizzle Studio (UI xem DB) |

## Roadmap (chưa có)

Multi-tenant, Stripe billing, email reminder, file upload, full-text search tiếng Việt, i18n, PDF export, reservation queue khi sách hết.
