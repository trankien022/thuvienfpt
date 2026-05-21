'use client';

import { Suspense, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Loader2, BookMarked } from 'lucide-react';
import { toast } from 'sonner';
import { loginAction } from '@/lib/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-8 w-48 bg-slate-100 rounded-md animate-pulse" />
      <div className="h-4 w-64 bg-slate-100 rounded animate-pulse" />
      <div className="h-11 bg-slate-100 rounded-xl animate-pulse" />
      <div className="h-11 bg-slate-100 rounded-xl animate-pulse" />
      <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
    </div>
  );
}

function LoginForm() {
  const search = useSearchParams();
  const callbackUrl = search.get('callbackUrl') || '/dashboard';
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await loginAction(data);
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success('Chào mừng trở lại!');
      window.location.assign(callbackUrl);
    });
  }

  return (
    <div>
      <Link href="/" className="lg:hidden flex items-center gap-2 mb-8 text-blue-600">
        <BookMarked className="w-6 h-6" strokeWidth={1.75} />
        <span className="font-bold text-lg">Thư Viện FPT</span>
      </Link>

      <h2 className="text-h1 font-bold text-slate-900">Đăng nhập</h2>
      <p className="text-slate-500 text-body mt-2">
        Chào mừng trở lại. Vui lòng đăng nhập vào tài khoản của bạn.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <label htmlFor="email" className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.75} />
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="ten@fpt.edu.vn"
              required
              hasIconLeft
              autoComplete="email"
              disabled={isPending}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
            Mật khẩu
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.75} />
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              required
              hasIconLeft
              autoComplete="current-password"
              disabled={isPending}
            />
          </div>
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

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>

      <div className="mt-6 text-body text-slate-500 text-center">
        Chưa có tài khoản?{' '}
        <Link href="/register" className="text-blue-600 font-semibold hover:text-blue-700">
          Đăng ký ngay
        </Link>
      </div>

      <div className="mt-8 rounded-xl bg-blue-50 border border-blue-100 p-4">
        <p className="text-[12px] font-semibold text-blue-700 uppercase tracking-wider mb-2">Tài khoản demo</p>
        <ul className="text-[13px] text-slate-700 space-y-1 font-mono">
          <li>admin@fpt.edu.vn / password123</li>
          <li>librarian@fpt.edu.vn / password123</li>
          <li>minhanh@fpt.edu.vn / password123</li>
        </ul>
      </div>
    </div>
  );
}
