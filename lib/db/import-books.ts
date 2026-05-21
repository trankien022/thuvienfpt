import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { db } from './index';
import { books, categories, activities, borrows, reservations } from './schema';

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseCsv(content: string): Record<string, string>[] {
  const lines = content.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const header = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(',');
    const row: Record<string, string> = {};
    header.forEach((key, i) => {
      row[key] = (cols[i] ?? '').trim();
    });
    return row;
  });
}

function cleanTitle(rawTitle: string, shelf: string): string {
  if (!shelf) return rawTitle.trim();
  const prefix = `${shelf} - `;
  if (rawTitle.startsWith(prefix)) return rawTitle.slice(prefix.length).trim();
  return rawTitle.trim();
}

function titleCase(input: string): string {
  return input
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

async function main() {
  const csvPath = resolve(process.cwd(), 'danh-sach-sach.csv');
  const content = readFileSync(csvPath, 'utf8');
  const rows = parseCsv(content);

  console.log(`📖 Đọc ${rows.length} dòng từ CSV`);

  console.log('🧹 Xóa borrows / reservations / activities / books / categories cũ...');
  await db.delete(activities);
  await db.delete(reservations);
  await db.delete(borrows);
  await db.delete(books);
  await db.delete(categories);

  const uniqueCats = Array.from(
    new Set(
      rows
        .map((r) => r.category?.trim())
        .filter((c): c is string => Boolean(c) && c !== 'N/A' && c !== 'Other'),
    ),
  ).sort();

  uniqueCats.push('Khác');

  const insertedCats = await db
    .insert(categories)
    .values(
      uniqueCats.map((name) => ({
        name,
        slug: slugify(name),
      })),
    )
    .returning();

  console.log(`📚 Tạo ${insertedCats.length} categories`);

  const catBySlug = new Map(insertedCats.map((c) => [c.slug, c.id]));
  const otherCatId = catBySlug.get('khac')!;

  const bookValues = rows.map((r) => {
    const shelf = r.shelf?.trim() || null;
    const title = cleanTitle(r.title ?? '', shelf ?? '');
    const author = titleCase(r.author?.trim() || 'Không rõ');
    const publisher = r.publisher?.trim() || null;
    const code = r.code?.trim() || null;
    const quantity = Math.max(1, Number.parseInt(r.quantity ?? '1', 10) || 1);
    const categoryName = r.category?.trim();
    const categoryId =
      !categoryName || categoryName === 'N/A' || categoryName === 'Other'
        ? otherCatId
        : catBySlug.get(slugify(categoryName)) ?? otherCatId;

    return {
      title,
      author,
      categoryId,
      publisher,
      shelf,
      code,
      coverUrl: null,
      description: null,
      publishedYear: null,
      totalCopies: quantity,
      availableCopies: quantity,
    };
  });

  const BATCH = 200;
  let inserted = 0;
  for (let i = 0; i < bookValues.length; i += BATCH) {
    const slice = bookValues.slice(i, i + BATCH);
    await db.insert(books).values(slice);
    inserted += slice.length;
    console.log(`  ✓ Inserted ${inserted}/${bookValues.length}`);
  }

  console.log(`✅ Import xong ${inserted} sách`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Import lỗi:', err);
  process.exit(1);
});
