import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

export function resolveConnection(): { url: string; authToken?: string } {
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

export const db = drizzle(client, { schema });
export { schema, client };
