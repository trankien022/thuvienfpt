import nodemailer, { type Transporter } from 'nodemailer';
import type { EmailProvider, EmailMessage, SendResult } from '../types';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host) throw new Error('SMTP_HOST is required when EMAIL_PROVIDER=smtp');
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
    pool: true,
    maxConnections: 3,
  });
  return transporter;
}

export const smtpProvider: EmailProvider = {
  name: 'smtp',
  async send(msg: EmailMessage): Promise<SendResult> {
    const from = process.env.EMAIL_FROM;
    const to = Array.isArray(msg.to) ? msg.to.join(', ') : msg.to;
    try {
      const info = await getTransporter().sendMail({
        from,
        to,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      });
      return { ok: true, id: info.messageId ?? null };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },
};
