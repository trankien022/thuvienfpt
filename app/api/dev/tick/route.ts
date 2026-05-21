import { NextResponse } from 'next/server';
import { eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { borrows, reservations, systemState } from '@/lib/db/schema';
import { runTick } from '@/lib/jobs/run-tick';

function devOnly() {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_TICK === '1';
}

async function clearTickThrottle() {
  await db
    .insert(systemState)
    .values({ key: 'last_tick_at', value: '0', updatedAt: new Date() })
    .onConflictDoUpdate({ target: systemState.key, set: { value: '0', updatedAt: new Date() } });
}

async function expirePinsAtPast() {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db
    .update(reservations)
    .set({ expiresAt: yesterday })
    .where(eq(reservations.status, 'pinned'));
}

async function backdateActiveBorrows() {
  const past = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
  await db
    .update(borrows)
    .set({ dueAt: past })
    .where(inArray(borrows.status, ['active']));
}

export async function GET(req: Request) {
  if (!devOnly()) {
    return NextResponse.json({ ok: false, error: 'Disabled in production' }, { status: 403 });
  }

  const url = new URL(req.url);
  const expirePins = url.searchParams.get('expirePins') === '1';
  const overdue = url.searchParams.get('overdue') === '1';
  const force = url.searchParams.get('force') !== '0';

  const before = await snapshot();

  if (expirePins) await expirePinsAtPast();
  if (overdue) await backdateActiveBorrows();
  if (force) await clearTickThrottle();

  await runTick();

  const after = await snapshot();
  return NextResponse.json({ ok: true, before, after });
}

async function snapshot() {
  const [{ overdueCount }] = await db
    .select({ overdueCount: sql<number>`count(*)` })
    .from(borrows)
    .where(eq(borrows.status, 'overdue'));
  const [{ pinnedCount }] = await db
    .select({ pinnedCount: sql<number>`count(*)` })
    .from(reservations)
    .where(eq(reservations.status, 'pinned'));
  const [{ expiredCount }] = await db
    .select({ expiredCount: sql<number>`count(*)` })
    .from(reservations)
    .where(eq(reservations.status, 'expired'));
  return {
    overdueBorrows: Number(overdueCount),
    pinnedReservations: Number(pinnedCount),
    expiredReservations: Number(expiredCount),
  };
}
