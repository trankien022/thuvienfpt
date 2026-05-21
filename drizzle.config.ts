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
