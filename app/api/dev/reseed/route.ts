import { NextResponse } from 'next/server';
import { softReseed } from '@/lib/db/soft-reseed';

function devOnly() {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_TICK === '1';
}

export async function GET() {
  if (!devOnly()) {
    return NextResponse.json({ ok: false, error: 'Disabled in production' }, { status: 403 });
  }
  try {
    const result = await softReseed();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('[dev/reseed] failed:', err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'unknown' },
      { status: 500 },
    );
  }
}

export async function POST() {
  return GET();
}
