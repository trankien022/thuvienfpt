import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { client } from './index';

async function main() {
  const sqlPath = resolve(process.cwd(), 'lib/db/migrations/001_books_fts.sql');
  const sql = readFileSync(sqlPath, 'utf8');

  // Split on `END;` for triggers and `;` elsewhere — keep simple by splitting on `;\n` boundaries that aren't inside a trigger body.
  // Simpler: split on `;` followed by blank line OR end of block (END;)
  const statements = splitStatements(sql);

  for (const stmt of statements) {
    const trimmed = stmt.trim();
    if (!trimmed || trimmed.startsWith('--')) continue;
    try {
      await client.execute(trimmed);
    } catch (err) {
      console.error(`✗ Statement failed:\n${trimmed.slice(0, 200)}\n${err instanceof Error ? err.message : err}`);
      process.exit(1);
    }
  }

  const { rows } = await client.execute(
    `SELECT count(*) as c FROM books_fts`,
  );
  console.log(`✅ FTS setup OK — ${rows[0]?.c ?? 0} rows indexed in books_fts`);
  process.exit(0);
}

function splitStatements(sql: string): string[] {
  // Strip line comments
  const cleaned = sql
    .split('\n')
    .map((line) => (line.trimStart().startsWith('--') ? '' : line))
    .join('\n');

  const statements: string[] = [];
  let buf = '';
  let inTrigger = false;
  for (const line of cleaned.split('\n')) {
    buf += line + '\n';
    const upper = line.trim().toUpperCase();
    if (upper.startsWith('CREATE TRIGGER')) inTrigger = true;
    if (inTrigger) {
      if (upper === 'END;') {
        statements.push(buf);
        buf = '';
        inTrigger = false;
      }
      continue;
    }
    if (line.trim().endsWith(';')) {
      statements.push(buf);
      buf = '';
    }
  }
  if (buf.trim()) statements.push(buf);
  return statements;
}

main();
