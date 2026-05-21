import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageBooks } from '@/lib/permissions';
import { BookForm } from '@/components/app/book-form';

export default async function NewBookPage() {
  const session = await auth();
  if (!canManageBooks(session?.user)) redirect('/dashboard');

  const cats = await db.select().from(categories).orderBy(asc(categories.name));

  return (
    <div className="max-w-3xl">
      <Link
        href="/books"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-blue-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        Quay lại kho sách
      </Link>
      <div className="mb-6">
        <h1 className="text-h1 text-slate-900">Thêm sách mới</h1>
        <p className="text-body text-slate-500 mt-1.5">Bổ sung tài liệu mới vào kho thư viện.</p>
      </div>
      <BookForm mode="create" categories={cats} />
    </div>
  );
}
