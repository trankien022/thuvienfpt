import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('resolveConnection — URL selection logic', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_AUTH_TOKEN;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('uses TURSO_DATABASE_URL when set', async () => {
    process.env.TURSO_DATABASE_URL = 'libsql://example.turso.io';
    process.env.TURSO_AUTH_TOKEN = 'token-xyz';
    const { resolveConnection } = await import('@/lib/db/index');
    const conn = resolveConnection();
    expect(conn.url).toBe('libsql://example.turso.io');
    expect(conn.authToken).toBe('token-xyz');
  });

  it('falls back to file URL when TURSO env not set', async () => {
    process.env.DATABASE_URL = './data/test.db';
    const { resolveConnection } = await import('@/lib/db/index');
    const conn = resolveConnection();
    expect(conn.url).toMatch(/^file:.*data\/test\.db$/);
    expect(conn.authToken).toBeUndefined();
  });

  it('defaults to data/thuvien.db when no env set', async () => {
    const { resolveConnection } = await import('@/lib/db/index');
    const conn = resolveConnection();
    expect(conn.url).toMatch(/^file:.*data\/thuvien\.db$/);
    expect(conn.authToken).toBeUndefined();
  });
});
