# Product Requirements Document — Thư Viện FPT

## 1. Product Overview

**Thư Viện FPT** là hệ thống quản lý thư viện SaaS dành cho sinh viên, giảng viên và thủ thư FPT. Hệ thống cho phép tìm kiếm, mượn, gia hạn và đặt giữ sách; thủ thư duyệt yêu cầu và quản lý kho; admin quản lý độc giả và nhật ký email.

UI tiếng Việt, single-tenant, tông màu chủ đạo trắng + xanh biển (Minimalism + Soft UI).

## 2. Target Users & Roles

Ba role với hierarchy: `admin` > `librarian` > `member`.

- **Member** (độc giả): Sinh viên/giảng viên — tìm sách, gửi yêu cầu mượn, gia hạn, đặt giữ, xem lịch sử.
- **Librarian** (thủ thư): Member quyền + duyệt/từ chối yêu cầu mượn, ghi nhận trả sách, quản lý kho sách.
- **Admin** (quản trị): Librarian quyền + quản lý độc giả (đổi vai trò, vô hiệu hoá), xem nhật ký email.

### Demo accounts (password: `password123`)
- `admin@fpt.edu.vn` — admin
- `librarian@fpt.edu.vn` — librarian
- `minhanh@fpt.edu.vn` — member

## 3. Core Features

### 3.1 Authentication
- Đăng nhập email + mật khẩu (NextAuth v5).
- Đăng ký tài khoản mới (mặc định role `member`).
- Đăng xuất, redirect sau login về `callbackUrl` hoặc `/dashboard`.
- Auth pages dùng split layout (lg+): trái panel gradient blue + brand, phải card form trắng. Dưới `lg` form full-width.

### 3.2 Dashboard `/dashboard`
- Hero greeting tiếng Việt theo thời điểm trong ngày + tên user.
- KPI grid theo role:
  - **Member**: Đang mượn / Chờ duyệt / Đặt giữ / Quá hạn / Đã đọc.
  - **Librarian/Admin**: Tổng số bản sách / Đang được mượn / Quá hạn / Đặt giữ / Tổng thành viên.
- Panel "Sắp đến hạn / Quá hạn" — list các borrow `dueAt` ≤ 3 ngày.
- Panel "Hoạt động gần đây" — 8 hoạt động mới nhất.
- Member dashboard có thêm: Sách đang mượn, Đặt giữ của bạn, Đề xuất sách (random).
- Librarian banner CTA khi có yêu cầu mượn pending.

### 3.3 Catalog `/books`
- Hero search input + chip filter (Tất cả / Còn sách / Hết sách).
- Dropdown lọc theo thể loại.
- Grid 1/2/3/4 cột (sm/md/lg/xl) các book card.
- Mỗi card: cover (gradient placeholder nếu thiếu), title, author, badge availability với icon, hover elevate.
- Search hỗ trợ tiếng Việt có dấu / không dấu / `đ↔d` (FTS5 + replace ở `lib/db/search.ts`).
- Empty state có action "Xoá bộ lọc".
- Pagination 12 sách/trang.

### 3.4 Book Detail `/books/[id]`
- Layout 2 cột (lg+): trái sticky cover + primary action; phải metadata + description + reservation/borrow info.
- Badges: availability, waiting count, năm xuất bản, ISBN — đều có icon.
- Action `BorrowButton` (khi còn sách) hoặc `ReservationButton` (khi hết).
- `ReservationStatusCard` hiển thị nếu user có reservation đang waiting/pinned.
- Stack 1 cột dưới `lg`.

### 3.5 Borrow Lifecycle `/borrows`
Tabs theo role:
- **Member**: Đang mượn / Chờ duyệt / Đặt giữ / Lịch sử.
- **Librarian**: Chờ duyệt / Đang mượn / Quá hạn / Hàng đợi / Đã hoàn tất.

Server actions:
- `requestBorrow` — tạo borrow status `pending`. KHÔNG decrement copies.
- `approveBorrow` (librarian) — set `active`, set `dueAt = now + 14d`, decrement `availableCopies`.
- `rejectBorrow` (librarian) — set `rejected`.
- `cancelBorrow` (owner, only pending) — set `cancelled`.
- `returnBorrow` (librarian) — set `returned`, increment `availableCopies`, promote next reservation.
- `renewBorrowAction` — `dueAt += 14d`, `renewalCount++`, reset `notifiedAt`. Eligibility: status `active`, không có waiter, `renewalCount < MAX_RENEWALS=2`, không quá hạn.

Constants: `lib/constants/borrow.ts`. Eligibility helper `canRenewBorrow()` trả `{ok: true} | {ok: false, reason}` mapped sang Vietnamese text qua `REASON_TEXT`.

### 3.6 Reservation FIFO Queue
- Khi `availableCopies = 0`, member có thể đặt giữ.
- `requestReservation` — tạo reservation status `waiting` với position cuối hàng đợi.
- `cancelReservation` (owner) — set `cancelled`.
- Trên `returnBorrow` → `promoteNextReservation(bookId)`: pin head waiter (status `pinned`, `expiresAt = now + 48h`) AND decrement `availableCopies` về 0 lại để giữ copy cho họ.
- `confirmReservationAction` (owner, only pinned) — convert thành borrow `active`.
- Tick model expire pinned reservation sau 48h, promote next waiter.
- `librarianCancelReservationAction` (librarian) — huỷ reservation của bất kỳ ai.

### 3.7 Admin: Members `/members`
- Bảng danh sách user với search (tên/email) + filter role.
- Cột: thành viên / vai trò / đang mượn / trạng thái / ngày tham gia / actions.
- Actions: đổi role, vô hiệu hoá / kích hoạt lại (admin only). Không tự đổi mình.

### 3.8 Admin: Books CRUD `/admin/books`
- Bảng quản lý sách với search (tên/tác giả).
- Form thêm/sửa: title, author, ISBN, thể loại, năm xb, URL ảnh, số bản, mô tả.
- Xoá sách (kèm confirm dialog).
- `availableCopies` được tính tự động dựa trên số đang mượn, không edit trực tiếp.

### 3.9 Admin: Email Log `/admin/emails`
- Bảng 50 email gần nhất.
- Cột: thời điểm / template / người nhận / trạng thái (sent/failed/skipped) / provider ID / ghi chú error.
- Status badge có icon.

### 3.10 Email Notifications
- Provider abstraction: `EMAIL_PROVIDER=console|smtp|resend`. Default `console` ghi stdout (dev không cần SMTP).
- Idempotency 2 layers:
  1. `borrows.notifiedAt` JSON map per offset (`due_soon`, `due_today`, `overdue_3/6/9`).
  2. `email_log` unique(`template`, `entity_id`, `sent_day`).
- Templates: due reminder, overdue reminder, borrow approved, reservation pinned, reservation expired.
- Fire-and-forget (`void sendEmail()`) — không block request.

### 3.11 Tick Model (no cron)
`lib/jobs/run-tick.ts` chạy ở top of `/dashboard` và `/borrows`. Throttle 60s. 4 tasks isolated try/catch:
1. Mark overdue (active borrow vượt `dueAt`).
2. Send borrow reminders.
3. Expire pinned reservations.
4. Promote next waiter when copies available.

## 4. UI/UX Requirements (Redesigned)

### Design Tokens
- **Primary**: blue-600 `#2563EB`, blue-700 `#1D4ED8` hover, blue-50 `#EFF6FF` highlight.
- **Surface**: white, slate-50 page bg, slate-100 alt rows.
- **Text**: slate-900 heading, slate-700 body, slate-500 meta, slate-400 chỉ placeholder/disabled.
- **Semantic**: emerald (success/còn sách), amber (warning/sắp hết hạn), red (error/quá hạn).
- **Tỉ lệ màu**: ~70% white/slate-50, ~20% slate scale, ~10% blue accent.
- **Font**: Inter (load qua Google Fonts với `display=swap`).

### Layout
- App shell: sidebar trái (260px, role-based nav theo group), navbar trên (sticky `z-30`, search global, user menu), main `max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8`.
- Sidebar drawer mobile `z-40`. Dropdown `z-50`. Modal `z-[60]`. Toast `z-[70]`.

### Components
- **Card**: `rounded-2xl bg-white border border-slate-200 shadow-card`.
- **Hover card**: thêm `hover:shadow-card-hover hover:border-blue-100 hover:-translate-y-0.5 transition-all duration-[250ms] ease-std cursor-pointer`.
- **Button primary**: `bg-blue-600 text-white shadow-btn-primary hover:bg-blue-700`. Disabled khi pending + spinner inline.
- **Input**: `h-11 rounded-xl border-[1.5px] border-slate-200`, focus `border-blue-600 shadow-focus-blue`.
- **Badge**: 5 variants (success/warning/error/info/neutral), luôn có icon + text (không color-only).
- **Chip**: filter pill, `aria-pressed`, active `bg-blue-600 text-white`.
- **Empty state**: icon `bg-blue-50 text-blue-600`, title H4, description, optional action button.
- **Stat tile**: icon ô vuông `w-11 h-11 rounded-xl`, value `28px font-bold`, label slate-500.

### Accessibility (WCAG AA+)
- Focus ring `shadow-focus-blue` trên mọi interactive element khi tab.
- Skip link "Bỏ qua tới nội dung chính" → `#main-content`.
- `aria-label` tiếng Việt cho icon-only button.
- Mọi `<input>` có `<label htmlFor>` (nếu hidden dùng `sr-only`).
- Error message `role="alert"` + `aria-live="assertive"`.
- Status indicator có icon + text (không chỉ màu).
- Body text contrast ≥ 4.5:1 (slate-700+ trên white).
- `prefers-reduced-motion: reduce` tắt animation/transition.

### Performance
- Image lazy loading cho cover sách trong grid.
- Inter font `display=swap`.
- Suspense + skeleton loading cho list pages (`books`, `dashboard`, `borrows`).
- Backdrop blur tiết chế: chỉ navbar khi scroll + dropdown user menu.

## 5. Technical Stack

- **Framework**: Next.js 15 (App Router), React 19.
- **Language**: TypeScript.
- **Styling**: Tailwind CSS 3.4 + tokens trong `tailwind.config.ts` + design ref trong `thuvienfpt.com-DESIGN.md`.
- **DB**: SQLite via `@libsql/client` (file `data/thuvien.db`), Drizzle ORM.
- **Auth**: NextAuth v5 beta.
- **Forms**: react-hook-form + zod.
- **Icons**: lucide-react.
- **Toast**: sonner (top-right).
- **Email**: nodemailer (SMTP) hoặc console.
- **Search**: SQLite FTS5 với `unicode61 remove_diacritics 2` + manual `đ↔d` replace.

## 6. Critical Test Scenarios

### 6.1 Authentication flow
- Đăng nhập với 3 demo account → redirect đúng `/dashboard`.
- Đăng nhập sai → toast error tiếng Việt + `role="alert"`.
- Đăng ký với email mới → tạo tài khoản role member, redirect dashboard.
- Đăng xuất → redirect `/login`.

### 6.2 Catalog & Search
- `/books` hiển thị grid sách.
- Search "Clean Code" → trả kết quả phù hợp.
- Search "lập trình" (có dấu) và "lap trinh" (không dấu) → cùng kết quả.
- Search "đường" và "duong" → cùng kết quả.
- Filter "Còn sách" → chỉ hiện sách availableCopies > 0.
- Filter "Hết sách" → chỉ hiện sách availableCopies = 0.
- Empty result → hiển thị "Không tìm thấy sách phù hợp" + button "Xoá bộ lọc".
- Pagination chuyển trang đúng.

### 6.3 Borrow flow (member + librarian)
- Member click "Mượn sách" trên book detail → toast success, status pending.
- Librarian vào `/borrows?tab=pending` thấy yêu cầu, click "Duyệt" → status active, member nhận email approved.
- Member thấy sách trong tab "Đang mượn" với hạn 14 ngày sau.
- Member click "Gia hạn" → dueAt += 14d, renewalCount = 1.
- Librarian click "Trả sách" → status returned, availableCopies++.

### 6.4 Reservation flow
- Member B đặt giữ sách hết → reservation waiting position 1.
- Member A trả sách → reservation B chuyển pinned, expiresAt = +48h, member B nhận email.
- Member B click "Xác nhận mượn" trên book detail → tạo borrow active.
- Hoặc member B không xác nhận trong 48h → tick expire, promote next waiter (nếu có).

### 6.5 Admin
- Admin vào `/members` → thấy tất cả user.
- Admin đổi role một user member thành librarian → user đó thấy `/admin/books` trong sidebar.
- Admin vô hiệu hoá user → user không login được.
- Admin vào `/admin/books/new` → tạo sách mới → sách xuất hiện trong `/books`.
- Admin sửa sách → cập nhật phản ánh ngay.
- Admin xoá sách (confirm) → sách biến mất khỏi catalog.
- Admin vào `/admin/emails` → thấy log email.

### 6.6 Permissions
- Member truy cập `/members` → redirect `/dashboard`.
- Member truy cập `/admin/books` → redirect.
- Librarian truy cập `/admin/emails` → redirect (chỉ admin).
- Chưa login truy cập `/dashboard` → redirect `/login?callbackUrl=/dashboard`.

### 6.7 UI/UX (Redesign verification)
- Sidebar hiện đúng nav item theo role; active item có indicator trái xanh.
- Navbar search submit → navigate `/books?q=...`.
- Skip link xuất hiện khi tab keyboard ngay sau load page.
- Tất cả button/link/input có focus ring xanh khi tab.
- Hover trên book card có shadow elevate + translate-y nhẹ.
- Empty state luôn có icon + title + description tiếng Việt.
- Status badge luôn có icon (CheckCircle2/AlertTriangle/...) bên cạnh text.
- Reduced motion: bật `prefers-reduced-motion` → animation tắt.
- Responsive: 375px / 768px / 1024px / 1440px không có horizontal scroll.
- Mobile: sidebar ẩn, mở qua hamburger menu, drawer overlay z-40.

## 7. Out of Scope (Non-goals)

- Dark mode (palette chỉ định nghĩa light).
- Đa ngôn ngữ (chỉ tiếng Việt).
- Mobile native app (chỉ web responsive).
- Payment / phí phạt online.
- Real-time updates (WebSocket).
- AI book recommendation engine.
