import type { EmailProvider } from './types';
import { consoleProvider } from './providers/console';
import { smtpProvider } from './providers/smtp';
import { resendProvider } from './providers/resend';

let cached: EmailProvider | null = null;

export function getProvider(): EmailProvider {
  if (cached) return cached;
  const name = (process.env.EMAIL_PROVIDER ?? 'console').toLowerCase();
  switch (name) {
    case 'smtp':
      cached = smtpProvider;
      break;
    case 'resend':
      cached = resendProvider;
      break;
    case 'console':
    default:
      cached = consoleProvider;
      break;
  }
  return cached;
}

export function resetProvider() {
  cached = null;
}
