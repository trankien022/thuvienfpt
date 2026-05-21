import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { books, categories } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';
import { BookForm } from '@/components/app/book-form';

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!canManageBooks(session?.user)) redirect('/dashboard');

  const { id } = await params;
  const [book] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  if (!book) notFound();

  const cats = await db.select().from(categories).orderBy(asc(categories.name));

  return (
    <div className="max-w-3xl">
      <Link
        href={`/books/${id}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-blue-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        Quay lại trang sách
      </Link>
      <div className="mb-6">
        <h1 className="text-h1 text-slate-900">Chỉnh sửa sách</h1>
        <p className="text-body text-slate-500 mt-1.5">Cập nhật thông tin của "{book.title}".</p>
      </div>
      <BookForm mode="edit" initial={book} categories={cats} />
    </div>
  );
}
