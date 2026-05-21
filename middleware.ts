import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { NextResponse } from 'next/server';
import type { Role } from '@/lib/db/schema';

const PUBLIC_PATHS = ['/login', '/register', '/api/auth', '/api/dev'];
const ADMIN_ONLY_PATHS = ['/members', '/admin/emails'];
const LIBRARIAN_OR_ADMIN_PATHS = ['/admin'];

const { auth } = NextAuth({
  session: { strategy: 'jwt' },
  providers: [Credentials({ async authorize() { return null; } })],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role: Role }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id: string }).id = token.id as string;
        (session.user as { role: Role }).role = token.role as Role;
      }
      return session;
    },
  },
});

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
  const session = req.auth;

  if (isPublic) {
    if (session && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL('/login', req.url);
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  const role = (session.user as { role?: Role } | undefined)?.role;

  if (ADMIN_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    if (role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard?denied=admin', req.url));
    }
  } else if (LIBRARIAN_OR_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    if (role !== 'admin' && role !== 'librarian') {
      return NextResponse.redirect(new URL('/dashboard?denied=librarian', req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
