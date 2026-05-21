'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createBookAction, updateBookAction, deleteBookAction } from '@/lib/actions/books';

type Category = { id: string; name: string };

export type BookFormValues = {
  id?: string;
  title?: string;
  author?: string;
  isbn?: string | null;
  categoryId?: string | null;
  coverUrl?: string | null;
  description?: string | null;
  publishedYear?: number | null;
  publisher?: string | null;
  shelf?: string | null;
  code?: string | null;
  totalCopies?: number;
};

export function BookForm({
  mode,
  initial,
  categories,
}: {
  mode: 'create' | 'edit';
  initial?: BookFormValues;
  categories: Category[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = mode === 'create'
        ? await createBookAction(data)
        : await updateBookAction(initial!.id!, data);
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? 'Đã lưu');
      router.push(res.id ? `/books/${res.id}` : '/books');
      router.refresh();
    });
  }

  function onDelete() {
    if (!initial?.id) return;
    if (!confirm('Bạn chắc chắn muốn xoá sách này? Hành động không thể hoàn tác.')) return;
    startDeleteTransition(async () => {
      const res = await deleteBookAction(initial.id!);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? 'Đã xoá');
      router.push('/books');
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-6 space-y-5">
        <h2 className="text-h4 text-slate-900">Thông tin cơ bản</h2>

        <Field id="title" label="Tên sách" required>
          <Input id="title" name="title" required defaultValue={initial?.title ?? ''} placeholder="Ví dụ: Clean Code" disabled={isPending} />
        </Field>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field id="author" label="Tác giả" required>
            <Input id="author" name="author" required defaultValue={initial?.author ?? ''} placeholder="Robert C. Martin" disabled={isPending} />
          </Field>
          <Field id="isbn" label="ISBN">
            <Input id="isbn" name="isbn" defaultValue={initial?.isbn ?? ''} placeholder="9780132350884" disabled={isPending} />
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field id="categoryId" label="Thể loại">
            <select
              id="categoryId"
              name="categoryId"
              defaultValue={initial?.categoryId ?? ''}
              disabled={isPending}
              className="appearance-none w-full h-11 rounded-xl border-[1.5px] border-slate-200 bg-white px-4 pr-9 text-[14px] text-slate-900 cursor-pointer transition-all duration-200 ease-std hover:border-slate-300 focus:outline-none focus:border-blue-600 focus:shadow-focus-blue disabled:bg-slate-50"
            >
              <option value="">— Chưa phân loại —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="publishedYear" label="Năm xuất bản">
            <Input
              id="publishedYear"
              name="publishedYear"
              type="number"
              min={0}
              max={3000}
              defaultValue={initial?.publishedYear ?? ''}
              placeholder="2018"
              disabled={isPending}
            />
          </Field>
        </div>

        <Field id="coverUrl" label="URL ảnh bìa" hint="Dán đường dẫn ảnh JPG/PNG hợp lệ.">
          <Input
            id="coverUrl"
            name="coverUrl"
            type="url"
            defaultValue={initial?.coverUrl ?? ''}
            placeholder="https://covers.openlibrary.org/b/id/8855128-L.jpg"
            disabled={isPending}
          />
        </Field>

        <Field id="totalCopies" label="Số bản trong kho" required hint="Hệ thống tự tính số bản còn lại dựa trên số đang được mượn.">
          <Input
            id="totalCopies"
            name="totalCopies"
            type="number"
            min={1}
            max={9999}
            required
            defaultValue={initial?.totalCopies ?? 1}
            disabled={isPending}
          />
        </Field>

        <Field id="description" label="Mô tả">
          <textarea
            id="description"
            name="description"
            rows={5}
            defaultValue={initial?.description ?? ''}
            placeholder="Giới thiệu ngắn về cuốn sách..."
            disabled={isPending}
            className="w-full rounded-xl border-[1.5px] border-slate-200 bg-white px-4 py-3 text-[14px] text-slate-900 leading-relaxed transition-all duration-200 ease-std placeholder:text-slate-400 hover:border-slate-300 focus:outline-none focus:border-blue-600 focus:shadow-focus-blue disabled:bg-slate-50"
          />
        </Field>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-6 space-y-5">
        <h2 className="text-h4 text-slate-900">Thông tin thư viện</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field id="shelf" label="Mã kệ" hint="Ví dụ: FT1, FT2 — giúp sinh viên tìm sách trên kệ.">
            <Input id="shelf" name="shelf" defaultValue={initial?.shelf ?? ''} placeholder="FT1" disabled={isPending} />
          </Field>
          <Field id="publisher" label="Nhà xuất bản">
            <Input id="publisher" name="publisher" defaultValue={initial?.publisher ?? ''} placeholder="NXB Trẻ" disabled={isPending} />
          </Field>
        </div>

        <Field id="code" label="Mã sách" hint="Mã định danh nội bộ (tùy chọn).">
          <Input id="code" name="code" defaultValue={initial?.code ?? ''} placeholder="abc123" disabled={isPending} />
        </Field>
      </div>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-red-600"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? 'Đang lưu...' : mode === 'create' ? 'Thêm sách' : 'Lưu thay đổi'}
          </Button>
          <Button type="button" variant="ghost" asChild>
            <Link href="/books">Hủy</Link>
          </Button>
        </div>
        {mode === 'edit' && (
          <Button type="button" variant="danger" onClick={onDelete} disabled={isDeleting || isPending}>
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" strokeWidth={1.75} />}
            Xoá sách
          </Button>
        )}
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[12px] font-semibold text-slate-500 uppercase tracking-wider"
      >
        {label} {required && <span className="text-red-600 normal-case" aria-hidden>*</span>}
      </label>
      {children}
      {hint && <p className="text-[12px] text-slate-500">{hint}</p>}
    </div>
  );
}
