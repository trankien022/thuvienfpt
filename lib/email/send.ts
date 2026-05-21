import { db } from '@/lib/db';
import { emailLog, type EmailTemplate, type EmailStatus } from '@/lib/db/schema';
import type { EmailMessage } from './types';
import { getProvider } from './client';

export type SendEmailInput = EmailMessage & {
  template: EmailTemplate;
  entityType: 'borrow' | 'reservation';
  entityId: string;
};

function todayKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

async function recordLog(input: {
  to: string;
  template: EmailTemplate;
  entityId: string;
  entityType: string;
  status: EmailStatus;
  providerId?: string | null;
  error?: string;
}) {
  try {
    await db.insert(emailLog).values({
      toEmail: input.to,
      template: input.template,
      entityType: input.entityType,
      entityId: input.entityId,
      sentDay: todayKey(),
      status: input.status,
      providerId: input.providerId ?? null,
      error: input.error,
    });
    return true;
  } catch {
    // Unique violation = duplicate guard hit; treat as no-op
    return false;
  }
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; reason?: string }> {
  const from = process.env.EMAIL_FROM;
  const recipients = Array.isArray(input.to) ? input.to.filter(Boolean) : [input.to].filter(Boolean);

  if (!from || recipients.length === 0) {
    for (const to of recipients.length ? recipients : ['<unknown>']) {
      await recordLog({
        to,
        template: input.template,
        entityId: input.entityId,
        entityType: input.entityType,
        status: 'skipped',
        error: !from ? 'EMAIL_FROM not set' : 'no recipient',
      });
    }
    console.warn(`[email] skip ${input.template}: ${!from ? 'EMAIL_FROM not set' : 'no recipient'}`);
    return { ok: false, reason: !from ? 'no_sender' : 'no_recipient' };
  }

  // Dedup guard: try insert log first, if it fails (unique violation), skip send
  const inserted = await recordLog({
    to: recipients.join(','),
    template: input.template,
    entityId: input.entityId,
    entityType: input.entityType,
    status: 'sent',
  });
  if (!inserted) {
    return { ok: false, reason: 'duplicate' };
  }

  const provider = getProvider();
  try {
    const result = await provider.send({
      to: recipients.length === 1 ? recipients[0] : recipients,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (!result.ok) {
      // Update the log row to failed
      console.error(`[email] ${input.template} failed: ${result.error}`);
      return { ok: false, reason: result.error };
    }
    return { ok: true };
  } catch (err) {
    console.error('[email] unexpected error', err);
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  }
}
