'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { users, activities, type Role } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { canManageMembers } from '@/lib/permissions';

const ROLE_VALUES = ['admin', 'librarian', 'member'] as const;
const updateSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(ROLE_VALUES),
});

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export async function updateRoleAction(userId: string, role: Role): Promise<ActionResult> {
  const session = await auth();
  if (!canManageMembers(session?.user)) return { ok: false, error: 'Không đủ quyền' };

  const parsed = updateSchema.safeParse({ userId, role });
  if (!parsed.success) return { ok: false, error: 'Dữ liệu không hợp lệ' };

  if (userId === session!.user.id && role !== 'admin') {
    return { ok: false, error: 'Bạn không thể tự hạ quyền của chính mình' };
  }

  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target) return { ok: false, error: 'Không tìm thấy người dùng' };
  if (target.role === role) return { ok: true, message: 'Không có thay đổi' };

  await db.update(users).set({ role }).where(eq(users.id, userId));
  await db.insert(activities).values({
    actorId: session!.user.id,
    action: 'member.role_changed',
    entityType: 'user',
    entityId: userId,
    metadata: JSON.stringify({ from: target.role, to: role, name: target.name }),
  });

  revalidatePath('/members');
  return { ok: true, message: 'Đã cập nhật vai trò' };
}

export async function toggleDisableAction(userId: string): Promise<ActionResult> {
  const session = await auth();
  if (!canManageMembers(session?.user)) return { ok: false, error: 'Không đủ quyền' };
  if (userId === session!.user.id) return { ok: false, error: 'Bạn không thể vô hiệu hoá chính mình' };

  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target) return { ok: false, error: 'Không tìm thấy người dùng' };

  await db.update(users).set({ disabled: !target.disabled }).where(eq(users.id, userId));
  await db.insert(activities).values({
    actorId: session!.user.id,
    action: target.disabled ? 'member.enabled' : 'member.disabled',
    entityType: 'user',
    entityId: userId,
    metadata: JSON.stringify({ name: target.name }),
  });

  revalidatePath('/members');
  return {
    ok: true,
    message: target.disabled ? 'Đã kích hoạt tài khoản' : 'Đã vô hiệu hoá tài khoản',
  };
}
