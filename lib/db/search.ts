import { client } from './index';
import type { BookCardData } from '@/components/app/book-card';

export type SearchOptions = {
  q?: string;
  categorySlug?: string | null;
  shelf?: string | null;
  status?: 'available' | 'unavailable' | null;
  page: number;
  pageSize: number;
};

export type SearchResult = {
  rows: BookCardData[];
  total: number;
};

/**
 * Sanitize a free-text query into a safe FTS5 MATCH expression.
 * - Strips FTS5 reserved characters
 * - Folds Vietnamese đ/Đ → d (matches the index-side replacement)
 * - Quotes each token to prevent operator parsing
 * - Joins with implicit AND
 *
 * Returns empty string when nothing usable remains.
 */
export function buildMatch(q: string): string {
  return q
    .normalize('NFC')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[\"()\-^*:]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 1)
    .map((t) => `"${t}"`)
    .join(' ');
}

export async function searchBooks(opts: SearchOptions): Promise<SearchResult> {
  const matchExpr = opts.q ? buildMatch(opts.q) : '';
  const offset = (opts.page - 1) * opts.pageSize;

  const filters: string[] = [];
  const args: (string | number)[] = [];

  if (opts.categorySlug) {
    filters.push(`c.slug = ?`);
    args.push(opts.categorySlug);
  }
  if (opts.shelf) {
    filters.push(`b.shelf = ?`);
    args.push(opts.shelf);
  }
  if (opts.status === 'available') filters.push(`b.available_copies > 0`);
  if (opts.status === 'unavailable') filters.push(`b.available_copies <= 0`);

  if (matchExpr) {
    return await runFtsSearch(matchExpr, filters, args, opts.pageSize, offset);
  }
  return await runRecencySearch(filters, args, opts.pageSize, offset);
}

async function runFtsSearch(
  matchExpr: string,
  filters: string[],
  filterArgs: (string | number)[],
  limit: number,
  offset: number,
): Promise<SearchResult> {
  const where = ['books_fts MATCH ?', ...filters].join(' AND ');

  const rowsResult = await client.execute({
    sql: `
      SELECT
        b.id, b.title, b.author, b.cover_url AS coverUrl,
        b.shelf,
        b.total_copies AS totalCopies, b.available_copies AS availableCopies,
        c.name AS categoryName,
        bm25(books_fts, 3.0, 2.0, 1.0, 1.5, 2.0) AS rank
      FROM books_fts
      JOIN books b ON b.rowid = books_fts.rowid
      LEFT JOIN categories c ON c.id = b.category_id
      WHERE ${where}
      ORDER BY rank
      LIMIT ? OFFSET ?
    `,
    args: [matchExpr, ...filterArgs, limit, offset],
  });

  const countResult = await client.execute({
    sql: `
      SELECT count(*) AS total
      FROM books_fts
      JOIN books b ON b.rowid = books_fts.rowid
      LEFT JOIN categories c ON c.id = b.category_id
      WHERE ${where}
    `,
    args: [matchExpr, ...filterArgs],
  });

  return {
    rows: rowsResult.rows.map(mapRow),
    total: Number(countResult.rows[0]?.total ?? 0),
  };
}

async function runRecencySearch(
  filters: string[],
  filterArgs: (string | number)[],
  limit: number,
  offset: number,
): Promise<SearchResult> {
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';

  const rowsResult = await client.execute({
    sql: `
      SELECT
        b.id, b.title, b.author, b.cover_url AS coverUrl,
        b.shelf,
        b.total_copies AS totalCopies, b.available_copies AS availableCopies,
        c.name AS categoryName
      FROM books b
      LEFT JOIN categories c ON c.id = b.category_id
      ${where}
      ORDER BY b.created_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [...filterArgs, limit, offset],
  });

  const countResult = await client.execute({
    sql: `
      SELECT count(*) AS total
      FROM books b
      LEFT JOIN categories c ON c.id = b.category_id
      ${where}
    `,
    args: filterArgs,
  });

  return {
    rows: rowsResult.rows.map(mapRow),
    total: Number(countResult.rows[0]?.total ?? 0),
  };
}

function mapRow(row: Record<string, unknown>): BookCardData {
  return {
    id: String(row.id),
    title: String(row.title),
    author: String(row.author),
    coverUrl: row.coverUrl ? String(row.coverUrl) : null,
    totalCopies: Number(row.totalCopies),
    availableCopies: Number(row.availableCopies),
    categoryName: row.categoryName ? String(row.categoryName) : null,
    shelf: row.shelf ? String(row.shelf) : null,
  };
}
