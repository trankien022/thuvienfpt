import { client } from '@/lib/db';

async function main() {
  const { rows: [v] } = await client.execute('SELECT sqlite_version() as v');
  console.log('SQLite version:', v.v);

  try {
    await client.execute(`
      CREATE VIRTUAL TABLE IF NOT EXISTS _fts_check USING fts5(
        x, tokenize="unicode61 remove_diacritics 2"
      )
    `);
    await client.execute(`INSERT INTO _fts_check(rowid, x) VALUES (1, 'Tư duy nhanh')`);
    const r = await client.execute(`SELECT rowid FROM _fts_check WHERE _fts_check MATCH 'tu duy'`);
    await client.execute(`DROP TABLE _fts_check`);
    console.log(`FTS5 + remove_diacritics 2: ${r.rows.length === 1 ? '✓ supported' : '✗ broken'}`);
  } catch (err) {
    console.error('FTS5 check FAILED:', err);
    process.exit(1);
  }
  process.exit(0);
}

main();
