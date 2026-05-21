'use client';

import { useState } from 'react';
import { Navbar } from './navbar';
import { Sidebar } from './sidebar';
import type { Role } from '@/lib/db/schema';

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: Role; avatarUrl?: string | null };
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:text-[14px] focus:font-semibold focus:shadow-card-2"
      >
        Bỏ qua tới nội dung chính
      </a>
      <Navbar user={user} onMobileMenuToggle={() => setMobileOpen(true)} />
      <div className="flex-1 flex">
        <Sidebar role={user.role} open={mobileOpen} onClose={() => setMobileOpen(false)} />
        <main id="main-content" className="flex-1 min-w-0">
          <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
