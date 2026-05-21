'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-5">
          <AlertTriangle className="w-8 h-8" strokeWidth={1.5} />
        </div>
        <h1 className="text-h1 text-slate-900">Đã có lỗi xảy ra</h1>
        <p className="text-body text-slate-500 mt-2">
          {error.message || 'Hệ thống không xử lý được yêu cầu. Vui lòng thử lại sau giây lát.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={reset}>Thử lại</Button>
          <Button variant="secondary" asChild>
            <Link href="/dashboard">Về trang chính</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
