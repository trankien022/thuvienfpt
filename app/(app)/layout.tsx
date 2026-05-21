import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { AppShell } from '@/components/app/app-shell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  return (
    <AppShell
      user={{
        name: session.user.name ?? 'Người dùng',
        email: session.user.email ?? '',
        role: session.user.role,
        avatarUrl: session.user.image,
      }}
    >
      {children}
    </AppShell>
  );
}
