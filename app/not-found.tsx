import Link from 'next/link';
import { BookX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-5">
          <BookX className="w-8 h-8" strokeWidth={1.5} />
        </div>
        <h1 className="text-h1 text-slate-900">404 — Không tìm thấy</h1>
        <p className="text-body text-slate-500 mt-2">
          Trang hoặc tài liệu bạn đang tìm có thể đã bị xoá hoặc chưa từng tồn tại.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard">Về tổng quan</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/books">Tìm sách</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
