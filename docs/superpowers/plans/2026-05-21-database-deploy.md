# Database Deploy Configuration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cấu hình lại database connection để app deploy được lên Vercel mà giữ nguyên schema, FTS5, triggers.

**Architecture:** Đổi từ SQLite file local sang Turso (managed libsql) qua connection string. `lib/db/index.ts` và `drizzle.config.ts` chọn URL theo env (`TURSO_DATABASE_URL` → remote, fallback → local file). Không đụng schema, search logic, server actions, tick model.

**Tech Stack:** Next.js 15, Drizzle ORM, `@libsql/client` (đã có), Turso (libsql cloud), Vercel.

**Reference spec:** `docs/superpowers/specs/2026-05-21-database-deploy-design.md`

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `lib/db/index.ts` | Modify | Branch logic chọn libsql client URL theo env |
| `drizzle.config.ts` | Modify | Branch logic chọn dbCredentials theo env |
| `.env.example` | Modify | Document `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| `CLAUDE.md` | Modify | Bổ sung note Turso vào Stack quirks |
| `tests/db-connection.test.ts` | Create | Verify connection logic chọn đúng URL theo env |

Không tạo file mới ngoài 1 test. Schema, FTS migration SQL, search/server actions/tick/email — giữ nguyên.

---

## Task 1: Connection logic test (TDD red)

**Files:**
- Create: `tests/db-connection.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// tests/db-connection.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('lib/db/index — connection URL selection', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_AUTH_TOKEN;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('uses TURSO_DATABASE_URL when set', async () => {
    process.env.TURSO_DATABASE_URL = 'libsql://example.turso.io';
    process.env.TURSO_AUTH_TOKEN = 'token-xyz';
    const mod = await import('@/lib/db/index?turso');
    expect(mod.connectionUrl).toBe('libsql://example.turso.io');
    expect(mod.connectionAuthToken).toBe('token-xyz');
  });

  it('falls back to file URL when TURSO env not set', async () => {
    process.env.DATABASE_URL = './data/test.db';
    const mod = await import('@/lib/db/index?file');
    expect(mod.connectionUrl).toMatch(/^file:.*data\/test\.db$/);
    expect(mod.connectionAuthToken).toBeUndefined();
  });

  it('defaults to data/thuvien.db when no env set', async () => {
    const mod = await import('@/lib/db/index?default');
    expect(mod.connectionUrl).toMatch(/^file:.*data\/thuvien\.db$/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/db-connection.test.ts`

Expected: FAIL — `connectionUrl` and `connectionAuthToken` are not exported from `lib/db/index.ts`.

- [ ] **Step 3: Commit failing test**

```bash
git add tests/db-connection.test.ts
git commit -m "test: add connection URL selection test (red)"
```

---

## Task 2: Update lib/db/index.ts to support Turso

**Files:**
- Modify: `lib/db/index.ts`

- [ ] **Step 1: Replace file content**

Current file:

```ts
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

const rawPath = process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
const dbPath = resolve(process.cwd(), rawPath);
const dbDir = dirname(dbPath);
if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });

const client = createClient({ url: `file:${dbPath}` });

export const db = drizzle(client, { schema });
export { schema, client };
```

New file:

```ts
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

function resolveConnection(): { url: string; authToken?: string } {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (tursoUrl) {
    return { url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN };
  }
  const rawPath = process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
  const dbPath = resolve(process.cwd(), rawPath);
  const dbDir = dirname(dbPath);
  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
  return { url: `file:${dbPath}` };
}

const conn = resolveConnection();
const client = createClient({ url: conn.url, authToken: conn.authToken });

export const connectionUrl = conn.url;
export const connectionAuthToken = conn.authToken;
export const db = drizzle(client, { schema });
export { schema, client };
```

- [ ] **Step 2: Run test to verify it passes**

Run: `npm test -- tests/db-connection.test.ts`

Expected: PASS — all 3 cases.

- [ ] **Step 3: Run full test suite to check no regression**

Run: `npm test`

Expected: All existing tests still pass (search, borrow, reservation, tick, email, permissions). Connection logic doesn't break anything because file mode behavior is preserved.

- [ ] **Step 4: Commit**

```bash
git add lib/db/index.ts
git commit -m "feat(db): support Turso connection via TURSO_DATABASE_URL env"
```

---

## Task 3: Update drizzle.config.ts to support Turso driver

**Files:**
- Modify: `drizzle.config.ts`

- [ ] **Step 1: Replace file content**

Current file:

```ts
import type { Config } from 'drizzle-kit';
import { resolve } from 'node:path';

const rawPath = process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
const absPath = resolve(process.cwd(), rawPath);

export default {
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: `file:${absPath}`,
  },
} satisfies Config;
```

New file:

```ts
import type { Config } from 'drizzle-kit';
import { resolve } from 'node:path';

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

const config: Config = tursoUrl
  ? {
      schema: './lib/db/schema.ts',
      out: './drizzle',
      dialect: 'turso',
      dbCredentials: {
        url: tursoUrl,
        authToken: tursoToken,
      },
    }
  : (() => {
      const rawPath =
        process.env.DATABASE_URL?.replace(/^\.\//, '') ?? 'data/thuvien.db';
      const absPath = resolve(process.cwd(), rawPath);
      return {
        schema: './lib/db/schema.ts',
        out: './drizzle',
        dialect: 'sqlite',
        dbCredentials: { url: `file:${absPath}` },
      };
    })();

export default config;
```

Note: drizzle-kit v0.28+ uses `dialect: 'turso'` (not `driver: 'turso'`). Check installed version with `npm ls drizzle-kit` — currently `^0.28.1` per package.json. If older, use `dialect: 'sqlite', driver: 'turso'` instead.

- [ ] **Step 2: Verify config still works in local mode**

Run: `npm run db:push` (from a shell with NO `TURSO_DATABASE_URL` set)

Expected: drizzle-kit reads schema and pushes to local `data/thuvien.db`. No errors. (If schema unchanged, output: `No schema changes, nothing to migrate.`)

- [ ] **Step 3: Commit**

```bash
git add drizzle.config.ts
git commit -m "feat(drizzle): support Turso dialect via TURSO_DATABASE_URL env"
```

---

## Task 4: Update .env.example

**Files:**
- Modify: `.env.example`

- [ ] **Step 1: Read current file**

Current `.env.example`:

```
# SQLite database file (relative to project root)
DATABASE_URL=./data/thuvien.db

# NextAuth v5
AUTH_SECRET=replace-this-with-a-random-string-min-32-chars
AUTH_URL=http://localhost:3000

# Optional: trust host in dev
AUTH_TRUST_HOST=true

# Email provider: console (default, log to stdout) | smtp | resend
EMAIL_PROVIDER=console
EMAIL_FROM=thuvien@fpt.edu.vn

# SMTP (only when EMAIL_PROVIDER=smtp)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Resend (only when EMAIL_PROVIDER=resend)
RESEND_API_KEY=
```

- [ ] **Step 2: Replace with updated content**

```
# Production (Turso): set 2 vars dưới để app dùng remote libsql cloud.
# Khi cả 2 trống, code fallback về SQLite file local (DATABASE_URL).
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=

# Local dev: SQLite file (dùng khi TURSO_DATABASE_URL trống)
DATABASE_URL=./data/thuvien.db

# NextAuth v5
AUTH_SECRET=replace-this-with-a-random-string-min-32-chars
AUTH_URL=http://localhost:3000

# Optional: trust host in dev
AUTH_TRUST_HOST=true

# Email provider: console (default, log to stdout) | smtp | resend
EMAIL_PROVIDER=console
EMAIL_FROM=thuvien@fpt.edu.vn

# SMTP (only when EMAIL_PROVIDER=smtp)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Resend (only when EMAIL_PROVIDER=resend)
RESEND_API_KEY=
```

- [ ] **Step 3: Commit**

```bash
git add .env.example
git commit -m "docs(env): document TURSO_DATABASE_URL and TURSO_AUTH_TOKEN"
```

---

## Task 5: Update CLAUDE.md with Turso note

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Find the "Stack quirks" section**

Read `CLAUDE.md`, locate the bullet list under `## Stack quirks`. The first bullet currently is:

```
- DB: `@libsql/client` (NOT `better-sqlite3` — native build fails on Node ≥22). File at `data/thuvien.db`.
```

- [ ] **Step 2: Append a new bullet after that line**

Add this bullet after the DB bullet:

```
- DB on prod: Turso (libsql cloud). When `TURSO_DATABASE_URL` env is set, `lib/db/index.ts` and `drizzle.config.ts` switch to remote URL + auth token. Without it, app falls back to local file. Run `db:push`/`db:seed`/`db:import` from a shell with TURSO env vars set to operate on prod DB. See `docs/superpowers/specs/2026-05-21-database-deploy-design.md` for details.
```

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "docs(claude): document Turso fallback contract for DB connection"
```

---

## Task 6: Manual deploy verification (no code changes)

This task is operational, not code. The engineer follows the spec's Section 5 flow against a real Turso DB. No new commits unless an issue is found.

**Files:** None (operational only).

- [ ] **Step 1: Provision Turso DB**

```bash
curl -sSfL https://get.tur.so/install.sh | bash
turso auth login
turso db create thuvien-fpt
turso db show thuvien-fpt --url
turso db tokens create thuvien-fpt
```

Capture both URL and token output.

- [ ] **Step 2: Add Turso env vars to local `.env`**

Open `.env` (gitignored) and add:

```
TURSO_DATABASE_URL=libsql://thuvien-fpt-<org>.turso.io
TURSO_AUTH_TOKEN=<token from previous step>
```

(Keep `DATABASE_URL=./data/thuvien.db` for fallback.)

- [ ] **Step 3: Push schema to Turso**

Run: `npm run db:push`

If blocked by data-loss prompt: `npx drizzle-kit push --force`.

Expected: schema applied. Verify: `turso db shell thuvien-fpt ".schema users"` shows the users table.

- [ ] **Step 4: Seed accounts + FTS**

Run: `npm run db:seed`

Expected: 3 demo accounts created, `books_fts` virtual table + triggers exist.

Verify: `turso db shell thuvien-fpt "SELECT email, role FROM users"` lists admin/librarian/member.

- [ ] **Step 5: Import books from CSV**

Run: `npm run db:import`

Expected: rows from `danh-sach-sach.csv` inserted into `books`, FTS index rebuilt.

Verify: `turso db shell thuvien-fpt "SELECT count(*) FROM books"` returns >0.
Verify: `turso db shell thuvien-fpt "SELECT count(*) FROM books_fts"` returns same number.

- [ ] **Step 6: Test FTS Vietnamese folding from Turso shell**

```bash
turso db shell thuvien-fpt "SELECT title FROM books_fts WHERE books_fts MATCH 'tieng' LIMIT 3"
turso db shell thuvien-fpt "SELECT title FROM books_fts WHERE books_fts MATCH 'tiếng' LIMIT 3"
```

Expected: both queries return same rows (diacritics folded by tokenizer).

```bash
turso db shell thuvien-fpt "SELECT title FROM books_fts WHERE books_fts MATCH 'doc' LIMIT 3"
turso db shell thuvien-fpt "SELECT title FROM books_fts WHERE books_fts MATCH 'đoc' LIMIT 3"
```

Expected: both return same rows (đ→d folded by trigger).

If either fails, STOP and investigate Turso's FTS5 build before deploying.

---

## Task 7: Local smoke test against Turso

**Files:** None (operational only).

- [ ] **Step 1: Run dev server with Turso env**

```bash
npm run dev
```

Expected: server starts on :3000. Console should NOT show "creating data/thuvien.db" because Turso URL is taking priority.

- [ ] **Step 2: Login flow check**

Open `http://localhost:3000`, login with `admin@fpt.edu.vn` / `password123`.

Expected: redirect to admin/dashboard area, no 500 errors in terminal.

- [ ] **Step 3: Search Vietnamese folding check**

Navigate to catalog page, search:
- "tieng viet" → should return books with "tiếng việt"
- "đọc" and "doc" → should return same results

Expected: both work via remote Turso.

- [ ] **Step 4: Borrow flow check**

As `minhanh@fpt.edu.vn` (member), request borrow on a book with `availableCopies > 0`.
Verify in Turso shell: `turso db shell thuvien-fpt "SELECT status, requested_at FROM borrows ORDER BY requested_at DESC LIMIT 1"` → status `pending`.

As `librarian@fpt.edu.vn`, approve. Verify: status `active`, `due_at` set ~14d from now, `availableCopies` decremented by 1.

- [ ] **Step 5: Tick check**

Hit `/dashboard` twice within 60s, then check:

```bash
turso db shell thuvien-fpt "SELECT key, value, updated_at FROM system_state WHERE key='last_tick_at'"
```

Expected: `last_tick_at` updated to a recent timestamp.

If all 5 steps pass, Turso integration works locally — proceed to Vercel deploy.

If any step fails, STOP. Diagnose before deploying. Common issues:
- Connection refused → check token has not expired
- "no such function" → libsql tokenizer mismatch (escalate to spec author)
- Schema mismatch → re-run `npm run db:push --force`

---

## Task 8: Vercel deploy

**Files:** None (operational, via Vercel dashboard or CLI).

- [ ] **Step 1: Connect repo to Vercel**

Via Vercel dashboard:
1. Import Git Repository → select `thuvien` repo
2. Framework: Next.js (auto-detected)
3. Root directory: `./`
4. Build command: `npm run build` (default)
5. Output directory: `.next` (default)

Do NOT click Deploy yet.

- [ ] **Step 2: Add environment variables**

In Vercel project Settings → Environment Variables, add for Production environment:

| Key | Value |
|---|---|
| `TURSO_DATABASE_URL` | `libsql://thuvien-fpt-<org>.turso.io` |
| `TURSO_AUTH_TOKEN` | token from `turso db tokens create` |
| `AUTH_SECRET` | output of `openssl rand -base64 32` |
| `AUTH_URL` | `https://<your-app>.vercel.app` (set after first deploy if URL unknown) |
| `AUTH_TRUST_HOST` | `true` |
| `EMAIL_PROVIDER` | `console` |
| `EMAIL_FROM` | `thuvien@fpt.edu.vn` |

- [ ] **Step 3: Trigger deploy**

Click Deploy. Wait for build to finish.

Expected: build succeeds. If it fails:
- Check build logs for missing env vars
- Check for `crypto.randomUUID()` errors → confirm Node runtime, not Edge
- Check for `data/` directory write errors → connection didn't fall through to Turso (check env vars are set on Production, not just Preview)

- [ ] **Step 4: Update AUTH_URL after first deploy**

If `AUTH_URL` was a placeholder, update it now to the actual Vercel URL (e.g. `https://thuvien-fpt.vercel.app`). Re-deploy if needed.

- [ ] **Step 5: Smoke test on production URL**

Open the Vercel URL. Run the same checks as Task 7 (login, search, borrow flow). Use Vercel function logs to inspect any 500 errors.

- [ ] **Step 6: Optional commit (only if env-related changes were made to code)**

If you discovered a missing env or config issue and edited code:

```bash
git add <changed-files>
git commit -m "fix: <whatever-the-issue-was>"
git push
```

---

## Task 9: Final verification checklist

**Files:** None.

Run through Section 8 of the spec (`docs/superpowers/specs/2026-05-21-database-deploy-design.md`) against the deployed app. Tick each box on the deployed site:

- [ ] Homepage loads
- [ ] Login admin → role redirect OK
- [ ] Login librarian → role redirect OK
- [ ] Login member → role redirect OK
- [ ] Search "tiếng việt" / "tieng viet" same results
- [ ] Search "đọc" / "doc" same results
- [ ] Empty search → fallback listing OK
- [ ] Member request borrow → `pending`, no decrement
- [ ] Librarian approve → `availableCopies` -1, status `active`, `dueAt` set
- [ ] Member renewal → `dueAt` +14d, `renewalCount` +1, `notifiedAt` reset
- [ ] Return → `availableCopies` +1, status `returned`
- [ ] Reservation flow: 0 copies → reserve → return → head waiter pinned, copy held (still 0)
- [ ] Vercel logs: tick runs ~ once per 60s with traffic
- [ ] `email_log` table populated after reminders trigger
- [ ] No 500 errors in Vercel logs

Mark all items above as completed. If any fail, capture the failure in a new issue/spec and roll back per spec Section 9.

---

## Done criteria

- [ ] All 9 tasks above completed
- [ ] App reachable on Vercel URL with all 3 demo accounts working
- [ ] All verification checklist items ticked
- [ ] Spec + plan committed to git on `main`

---

## Self-review

(Run after writing the plan above.)

**Spec coverage:**
- Section 3 architecture → Tasks 2-3 implement the connection branching
- Section 4 connection/env → Tasks 2-3 (code), Task 4 (.env.example), Task 8 (Vercel env)
- Section 5 data init → Tasks 6 (Turso DB provision + push + seed + import)
- Section 6 re-deploy → Documented in Task 5 (CLAUDE.md note); operational not code
- Section 7 risks → Mitigated via tests (Task 1-2), manual smoke (Task 6 step 6, Task 7), rollback in Done criteria
- Section 8 verification → Task 9
- Section 9 rollback → Referenced from Task 9
- Section 10 out-of-scope → No tasks (correct)
- Section 11 files touched → Tasks 2-5 cover all 4 code files

**Placeholder scan:** No "TBD"/"TODO"/"similar to"/empty steps — every step has either explicit code, exact command, or operational instruction.

**Type consistency:**
- `connectionUrl` and `connectionAuthToken` exports used in Task 1 test ↔ defined in Task 2 implementation ✓
- `resolveConnection()` helper in Task 2 — name consistent throughout ✓
- Env var names `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` consistent across Tasks 1, 2, 3, 4, 5, 6, 8 ✓
- Drizzle config `dialect: 'turso'` (Task 3) — flagged as version-dependent with fallback note for older drizzle-kit ✓
