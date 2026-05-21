import type { EmailProvider, EmailMessage, SendResult } from '../types';

const RULE = '─'.repeat(64);

export const consoleProvider: EmailProvider = {
  name: 'console',
  async send(msg: EmailMessage): Promise<SendResult> {
    const recipients = Array.isArray(msg.to) ? msg.to.join(', ') : msg.to;
    console.log(`\n${RULE}`);
    console.log(`📧 [console] ${msg.subject}`);
    console.log(`   To: ${recipients}`);
    console.log(RULE);
    console.log(msg.text);
    console.log(`${RULE}\n`);
    return { ok: true, id: null };
  },
};
