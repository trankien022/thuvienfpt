'use server';

import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { AuthError } from 'next-auth';
import { db } from '@/lib/db';
import { users, activities } from '@/lib/db/schema';
import { signIn, signOut } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Họ tên ít nhất 2 ký tự').max(80),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu ít nhất 6 ký tự'),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function loginAction(formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  }
  try {
    await signIn('credentials', {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirect: false,
    });
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: 'Email hoặc mật khẩu không đúng' };
    }
    throw err;
  }
}

export async function registerAction(formData: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  }

  const email = parsed.data.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { ok: false, error: 'Email này đã được đăng ký' };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const [u] = await db
    .insert(users)
    .values({ name: parsed.data.name, email, passwordHash, role: 'member' })
    .returning();

  await db.insert(activities).values({
    actorId: u.id,
    action: 'member.joined',
    entityType: 'user',
    entityId: u.id,
    metadata: JSON.stringify({ name: u.name }),
  });

  try {
    await signIn('credentials', { email, password: parsed.data.password, redirect: false });
  } catch {
    // ignore, user can manually sign in
  }
  return { ok: true };
}

export async function logoutAction() {
  await signOut({ redirect: false });
}
