import { BookMarked } from 'lucide-react';
import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute bottom-0 -left-24 w-96 h-96 rounded-full bg-blue-400/10 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2 text-white">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
            <BookMarked className="w-5 h-5" strokeWidth={2} />
          </div>
          <span className="font-bold text-lg">Thư Viện FPT</span>
        </Link>
        <div className="relative space-y-6">
          <h1 className="text-display font-bold leading-tight max-w-md">
            Tri thức trong tầm tay,<br />một cú nhấp chuột.
          </h1>
          <p className="text-blue-100 text-body-lg max-w-md">
            Hệ thống quản lý thư viện hiện đại cho sinh viên và giảng viên FPT — tìm kiếm,
            mượn và theo dõi tài liệu mọi lúc, mọi nơi.
          </p>
          <div className="flex gap-6 pt-4">
            <div>
              <div className="text-h2 font-bold">10K+</div>
              <div className="text-blue-200 text-caption">Đầu sách</div>
            </div>
            <div>
              <div className="text-h2 font-bold">5K+</div>
              <div className="text-blue-200 text-caption">Độc giả</div>
            </div>
            <div>
              <div className="text-h2 font-bold">99%</div>
              <div className="text-blue-200 text-caption">Hài lòng</div>
            </div>
          </div>
        </div>
        <p className="relative text-blue-200 text-caption">
          © 2026 Thư Viện FPT — Phát triển bởi Phòng CNTT
        </p>
      </div>
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
