# Database Deploy Configuration — Design Spec

**Date**: 2026-05-21
**Project**: Thư Viện FPT (thuvien-fpt)
**Goal**: Cấu hình lại database để app deploy được lên Vercel mà giữ tối đa code hiện có.

## 1. Background & current state

App đang chạy SQLite file `data/thuvien.db` qua `@libsql/client` ở file mode. Stack:

- Next.js 15 (App Router)
- Drizzle ORM với `dialect: 'sqlite'`
- `@libsql/client` (chọn vì `better-sqlite3` fail native build trên Node ≥22)
- FTS5 virtual table `books_fts` với `unicode61 remove_diacritics 2`
- Custom triggers fold `đ↔d` (vì `unicode61` không xử lý `đ` — codepoint riêng)
- Tick model in-request: `lib/jobs/run-tick.ts` chạy đầu request `/dashboard` và `/borrows`, throttle 60s

**Lý do không deploy được hiện tại**: Vercel serverless = filesystem read-only ở runtime, mỗi instance có FS riêng → file SQLite không persist và không share giữa instances.

## 2. Decision

| Aspect | Choice | Rationale |
|---|---|---|
| Platform | Vercel | Đã chọn (user input) |
| Database | Turso (managed libsql) | Giữ nguyên schema, FTS5, triggers, drizzle dialect — chỉ đổi connection string |
| Data init | Fresh start: schema + FTS + seed accounts + import CSV | MVP/demo cần có sách để demo flow; CSV `danh-sach-sach.csv` sẵn có; script `db:import` đã viết |
| Email provider | `console` (giữ nguyên) | Demo nội bộ, không cần gửi thật, tránh spam/abuse |
| Tick model | In-request (giữ nguyên) | Vercel Cron free tier 1 lần/ngày không đủ; trade-off chấp nhận được cho MVP |

## 3. Architecture

```
[ Browser ]
     │
     ▼
[ Next.js on Vercel (Node runtime) ]
     │
     │  libsql HTTP/WebSocket protocol + auth token
     ▼
[ Turso (libsql cloud) ]
   - Tables: users, books, categories, borrows, reservations,
             activities, email_log, system_state
   - Virtual table: books_fts (FTS5, unicode61 remove_diacritics 2)
   - Triggers: books_fts_ai/au/ad (fold đ→d trên insert/update/delete)
```

**Giữ nguyên hoàn toàn**:
- `lib/db/schema.ts`
- `drizzle.config.ts` (chỉ thêm branch logic chọn URL)
- `lib/db/migrations/001_books_fts.sql`
- `lib/db/search.ts` (`buildMatch()` đ→d)
- Server actions, tick model, email idempotency contract

**Thay đổi**:
- `lib/db/index.ts`: chọn URL từ `TURSO_DATABASE_URL` trước, fallback file local
- `drizzle.config.ts`: support cả 2 mode
- `.env.example`: thêm `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
- README/docs: workflow deploy

## 4. Connection & env strategy

### `lib/db/index.ts`

```ts
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

let client;
if (tursoUrl) {
  client = createClient({ url: tursoUrl, authToken: tursoToken });
} else {
  const rawPath = process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
  const dbPath = resolve(process.cwd(), rawPath);
  const dbDir = dirname(dbPath);
  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
  client = createClient({ url: `file:${dbPath}` });
}

export const db = drizzle(client, { schema });
export { schema, client };
```

### `drizzle.config.ts`

```ts
import type { Config } from 'drizzle-kit';
import { resolve } from 'node:path';

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

const baseConfig = {
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite' as const,
};

export default (
  tursoUrl
    ? {
        ...baseConfig,
        driver: 'turso',
        dbCredentials: { url: tursoUrl, authToken: tursoToken },
      }
    : (() => {
        const rawPath = process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
        const absPath = resolve(process.cwd(), rawPath);
        return {
          ...baseConfig,
          dbCredentials: { url: `file:${absPath}` },
        };
      })()
) satisfies Config;
```

### `.env.example` additions

```
# Production: Turso (libsql cloud) — set 2 vars này để dùng remote DB
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=

# Local dev: dùng khi 2 vars Turso ở trên trống
DATABASE_URL=./data/thuvien.db
```

### Vercel environment variables

| Var | Value |
|---|---|
| `TURSO_DATABASE_URL` | `libsql://thuvien-fpt-<org>.turso.io` |
| `TURSO_AUTH_TOKEN` | từ `turso db tokens create thuvien-fpt` |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_URL` | `https://<your-app>.vercel.app` |
| `AUTH_TRUST_HOST` | `true` |
| `EMAIL_PROVIDER` | `console` |
| `EMAIL_FROM` | `thuvien@fpt.edu.vn` |

## 5. Data init flow (first deploy)

```
[ Local máy ]
1. Cài Turso CLI:           curl -sSfL https://get.tur.so/install.sh | bash
2. Login:                   turso auth login
3. Tạo DB:                  turso db create thuvien-fpt
4. Lấy URL:                 turso db show thuvien-fpt --url
5. Tạo token:               turso db tokens create thuvien-fpt
6. Cập nhật .env local:     thêm 2 dòng vào file .env (gitignored):
                              TURSO_DATABASE_URL=libsql://...
                              TURSO_AUTH_TOKEN=...
                            (drizzle-kit và tsx --env-file=.env tự load.
                             Nếu prefer, có thể export shell vars — Node
                             ưu tiên process.env hơn .env file.)
7. Push schema lên Turso:   npm run db:push
                            (--force nếu bị block bởi data-loss prompt)
8. Seed accounts + FTS:     npm run db:seed
                            (wipe + seed admin/librarian/member, rồi tự
                             chain setup-fts.ts tạo virtual table + triggers)
9. Import sách CSV:         npm run db:import
                            (đọc danh-sach-sach.csv, insert books, chain
                             setup-fts để rebuild FTS index)

[ Vercel dashboard ]
10. Connect repo
11. Add env vars (Section 4)
12. Deploy

[ Verify ]
13. Login 3 demo accounts → role redirect đúng
14. Search VN có dấu/không dấu cho cùng kết quả
15. Borrow flow end-to-end
```

**Lưu ý về `.env`**: file `.env` là gitignored. Local dev không cần Turso vars — nếu trống, `lib/db/index.ts` fallback về SQLite file. Nhưng khi chạy `db:push`/`db:seed`/`db:import` với mục đích deploy lên Turso, cần TURSO vars trong `.env` (hoặc export shell). Sau khi deploy xong, có thể xóa khỏi `.env` để dev local quay lại SQLite file mode.

## 6. Re-deploy flow (sau lần đầu)

Khi schema thay đổi:

1. Pull code mới về local
2. Set env Turso trong shell hiện tại
3. `npm run db:push` — drizzle-kit sync schema lên Turso
4. Nếu có DDL custom mới (FTS hoặc tương tự): viết migration SQL trong `lib/db/migrations/`, chạy thủ công qua `turso db shell thuvien-fpt < file.sql` hoặc thêm vào `setup-fts.ts`
5. `git push` → Vercel auto-deploy code

**Quan trọng**: drizzle-kit không quản lý `books_fts` virtual table và triggers. Mỗi lần `db:push` không đụng FTS objects (chúng tồn tại độc lập). Nhưng nếu drop/recreate column trên `books`, có thể phải `db:fts:setup` lại để refresh trigger references — kiểm tra từng trường hợp.

## 7. Risks & mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| `drizzle-kit push --force` không chạy với Turso driver | Medium | Test trước. Backup: `drizzle-kit generate` → apply SQL qua `turso db shell` |
| FTS5 / triggers không hoạt động trên Turso | Low | Turso docs xác nhận hỗ trợ. Verify bằng test query sau setup |
| `unicode61 remove_diacritics 2` thiếu trong libsql build | Low | libsql là fork SQLite, dùng cùng FTS5 build. Verify bằng test "tieng viet" ↔ "tiếng việt" |
| Cold start chậm vì tick chạy đầu request | Low | Throttle 60s đã có. Acceptable cho MVP |
| Commit nhầm `data/thuvien.db` vào repo | Low | `.gitignore` đã list `data/` và `*.db` |
| Edge Runtime không support `crypto.randomUUID()` | Low | App default Node runtime cho server actions, không đổi |
| Token Turso bị leak | Medium | Token trong Vercel env vars (encrypted). KHÔNG commit `.env.production.local`. Rotate qua `turso db tokens create` nếu nghi ngờ |
| Rate limit Turso free tier (1B row reads/m) | Low | Demo MVP không đụng. Monitor qua Turso dashboard |

## 8. Verification checklist

Sau khi deploy, chạy lần lượt:

- [ ] Load homepage `https://<app>.vercel.app` → render OK
- [ ] Login `admin@fpt.edu.vn` / `password123` → redirect `/admin` (hoặc dashboard tùy role mapping)
- [ ] Login `librarian@fpt.edu.vn` → redirect đúng
- [ ] Login `minhanh@fpt.edu.vn` → redirect `/dashboard`
- [ ] Search "tiếng việt" và "tieng viet" → cùng kết quả
- [ ] Search "đọc" và "doc" → cùng kết quả (đ↔d)
- [ ] Empty search → fallback `created_at DESC` listing OK
- [ ] Member request borrow → trạng thái `pending`, `availableCopies` KHÔNG giảm
- [ ] Librarian approve → `availableCopies` giảm 1, status `active`, `dueAt` set
- [ ] Member renewal → `dueAt` extend 14d, `renewalCount` += 1, `notifiedAt` reset
- [ ] Return → `availableCopies` += 1, status `returned`
- [ ] Reservation flow: book hết copy → reserve → return → head waiter được pin (status `pinned`, `availableCopies` vẫn 0)
- [ ] Vercel logs: thấy tick chạy mỗi ~60s khi có traffic
- [ ] `email_log` table có row sau khi trigger reminder (check qua `turso db shell`)
- [ ] No 500 errors trong Vercel function logs

## 9. Rollback plan

**Trường hợp Turso fail/down**:
- Vercel dashboard → Deployments → revert về deploy trước đó (instant)
- Nếu cần fallback hoàn toàn: xóa `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` env vars → app dùng local file mode (không hoạt động trên Vercel nhưng dev local OK)

**Trường hợp data corrupted**:
- Turso dashboard có point-in-time restore (paid tier) hoặc:
- Local dev: chạy `npm run db:seed` từ Turso env để wipe + reseed (mất data live, chỉ làm khi accept)
- Backup chủ động: `turso db shell thuvien-fpt .dump > backup-YYYYMMDD.sql` định kỳ

**Trường hợp deploy code phá schema**:
- Revert code commit trên git → Vercel auto re-deploy
- Schema trên Turso: nếu cột bị drop, restore từ backup SQL hoặc `db:push` lại từ schema cũ

## 10. Out of scope (YAGNI)

Cố tình không làm trong scope này:

- Vercel Cron job cho tick (giữ in-request, migrate sau nếu cần)
- Email provider thật (giữ console)
- Multi-region replicas trên Turso
- Read replica / connection pooling tuning
- CI/CD step tự động chạy `db:push` (giữ thủ công cho an toàn)
- Backup tự động định kỳ (làm thủ công khi cần)
- Monitoring/alerting (Vercel built-in logs là đủ cho MVP)

## 11. Files touched

| File | Change |
|---|---|
| `lib/db/index.ts` | Branch logic chọn Turso vs file URL |
| `drizzle.config.ts` | Branch logic chọn Turso driver vs file |
| `.env.example` | Thêm `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| `CLAUDE.md` | Bổ sung note Turso trong section Stack quirks |
| `docs/superpowers/specs/2026-05-21-database-deploy-design.md` | Spec này (mới) |

Không file nào khác cần đụng — schema, migrations SQL, search logic, server actions, tick, email đều giữ nguyên.
