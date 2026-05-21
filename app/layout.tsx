import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Thư Viện FPT',
  description: 'Hệ thống quản lý thư viện hiện đại — tìm kiếm, mượn và quản lý tài liệu.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="font-sans">
        {children}
        <Toaster
          position="bottom-right"
          duration={4000}
          richColors
          closeButton
          toastOptions={{
            classNames: {
              toast: 'rounded-xl shadow-dropdown border-slate-200',
            },
          }}
        />
      </body>
    </html>
  );
}
