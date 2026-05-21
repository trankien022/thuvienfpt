# Thư Viện FPT — SaaS library MVP

Next.js 15 (App Router) + Drizzle + SQLite (libsql) + NextAuth v5 + Tailwind. Single-tenant. UI tiếng Việt.

## Design source of truth
`thuvienfpt.com-DESIGN.md` — color/spacing/shadow tokens map 1:1 to `tailwind.config.ts`. Don't introduce new tokens; reuse the palette (blue-600 primary, slate scale, semantic emerald/amber/red).

## Stack quirks
- DB: `@libsql/client` (NOT `better-sqlite3` — native build fails on Node ≥22). File at `data/thuvien.db`.
- DB on prod: Turso (libsql cloud). When `TURSO_DATABASE_URL` env is set, `lib/db/index.ts` and `drizzle.config.ts` switch to remote URL + auth token. Without it, app falls back to local file. Run `db:push`/`db:seed`/`db:import` from a shell with TURSO env vars set to operate on prod DB.
- drizzle-kit needs absolute `file:` URL; see `drizzle.config.ts`.
- `drizzle-kit push` blocks on a "data-loss" prompt even when adding NOT NULL columns with defaults — use `npx drizzle-kit push --force` (piped input does not work).
- NextAuth v5: augment only `next-auth` module; `next-auth/jwt` is not exported — cast `token.id`/`token.role` with `as`.
- Client pages using `useSearchParams()` MUST be wrapped in `<Suspense>` (see `app/(auth)/login/page.tsx`).
- Seed script: `tsx --env-file=.env lib/db/seed.ts` — `tsx` does not auto-load `.env`.

## OpenSpec quirks
- Create change: `openspec new change <name>` (NOT `openspec change new`).
- Change deltas use `## ADDED Requirements`; main specs at `openspec/specs/<cap>/spec.md` need `## Purpose` + `## Requirements` — `openspec validate` rejects without them.
- When archiving, sync delta → main by rewriting the heading and adding a Purpose paragraph.

## Search & FTS5 lifecycle
- Catalog search uses `books_fts` virtual table (FTS5, `unicode61 remove_diacritics 2`). drizzle-kit doesn't manage it — keep DDL in `lib/db/migrations/001_books_fts.sql` and run `npm run db:fts:setup` after `db:push`. `db:seed` chains setup automatically.
- `unicode61 remove_diacritics 2` does NOT fold `đ↔d` (separate codepoint, not d + mark). Triggers + `buildMatch()` in `lib/db/search.ts` REPLACE `đ/Đ → d` on both index and query sides — keep them in sync if either is edited.
- Empty / sanitized-empty `q` falls back to `created_at DESC` listing in `searchBooks()`. Don't add new search call sites — go through `lib/db/search.ts`.

## Action eligibility pattern
Server actions guarding multi-condition operations (renewal, borrow, reservation) follow: helper returns `{ok: true} | {ok: false, reason: <enum>}`, with a `REASON_TEXT` map in `lib/constants/<feature>.ts` reused by toast messages and disabled-button tooltips. Action calls helper and converts `reason` → user-facing Vietnamese text via the map. Don't inline checks.

## Commands
- `npm run dev` — dev server on :3000
- `npm run db:push` — sync schema to SQLite
- `npm run db:seed` — wipe + reseed (idempotent)
- `npm run build` — production build (run after schema/auth changes)

## Demo accounts (password: `password123`)
- `admin@fpt.edu.vn` (admin), `librarian@fpt.edu.vn` (librarian), `minhanh@fpt.edu.vn` (member)

## Auth & permissions
Roles: `admin` > `librarian` > `member`. Enforce in BOTH `middleware.ts` (route guard) AND server actions (data guard via `lib/permissions.ts`). Never trust client.

## Borrow lifecycle invariant
`availableCopies` only decrements on librarian approve, increments on return. Don't decrement on `requestBorrow`. Use SQL expression (`` sql`${books.availableCopies} - 1` ``) — no read-modify-write race. **Renewal**: `renewBorrowAction` extends `dueAt` by 14d, increments `renewalCount`, and resets `notifiedAt = '{}'` so reminders re-fire on the new due date. Eligibility centralized in `canRenewBorrow()` (`lib/permissions.ts`); constants in `lib/constants/borrow.ts`.

## Reservation invariant (FIFO queue)
When `availableCopies = 0`, members reserve. On `returnBorrow` → `promoteNextReservation(bookId)`: pin the head waiter AND decrement `availableCopies` back to keep the copy held for them. Pinned reservation has 48h to confirm; `runTick` expires & promotes the next waiter. Don't expose a freed copy in catalog while a reservation is pinned.

## Tick model (no cron, no queue)
`lib/jobs/run-tick.ts` runs at top of `/dashboard` and `/borrows` requests. Throttled to once per 60s via `system_state.last_tick_at`. Does 4 things: mark overdue → send borrow reminders → expire pinned reservations → pin head-of-queue when copies available. Each step `try/catch`-isolated. To migrate to external cron: expose `runTick()` via `/api/cron/tick` and remove the page-level calls.

## Email idempotency contract
Two layers prevent duplicate sends:
1. `borrows.notifiedAt` JSON map records each reminder offset (`due_soon`, `due_today`, `overdue_3/6/9`) keyed to the borrow.
2. `email_log` has `unique(template, entity_id, sent_day)` — `sendEmail()` inserts the log row FIRST and returns `{ ok: false, reason: 'duplicate' }` if the unique violation hits, skipping the actual send.

## Email provider abstraction
`EMAIL_PROVIDER=console|smtp|resend` chooses implementation in `lib/email/providers/`. Default `console` writes to stdout — dev never needs SMTP. `EMAIL_FROM` is required; missing it → status `skipped` in log, no error thrown. All `sendEmail()` calls are fire-and-forget (`void sendEmail(...)`) so a slow provider never blocks a request.
