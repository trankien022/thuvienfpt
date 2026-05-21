'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Mail, Lock, User, Loader2, BookMarked } from 'lucide-react';
import { toast } from 'sonner';
import { registerAction } from '@/lib/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await registerAction(data);
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success('Đăng ký thành công!');
      window.location.assign('/dashboard');
    });
  }

  return (
    <div>
      <Link href="/" className="lg:hidden flex items-center gap-2 mb-8 text-blue-600">
        <BookMarked className="w-6 h-6" strokeWidth={1.75} />
        <span className="font-bold text-lg">Thư Viện FPT</span>
      </Link>

      <h2 className="text-h1 font-bold text-slate-900">Tạo tài khoản</h2>
      <p className="text-slate-500 text-body mt-2">
        Đăng ký để khám phá hơn 10.000 đầu sách miễn phí.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <label htmlFor="name" className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
            Họ và tên
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.75} />
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="Nguyễn Văn A"
              required
              hasIconLeft
              autoComplete="name"
              disabled={isPending}
            />
          </div>
        </div>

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
              placeholder="Tối thiểu 6 ký tự"
              required
              minLength={6}
              hasIconLeft
              autoComplete="new-password"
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
          {isPending ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </Button>
      </form>

      <div className="mt-6 text-body text-slate-500 text-center">
        Đã có tài khoản?{' '}
        <Link href="/login" className="text-blue-600 font-semibold hover:text-blue-700">
          Đăng nhập
        </Link>
      </div>
    </div>
  );
}
