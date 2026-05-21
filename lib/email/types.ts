export type EmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
};

export type SendResult =
  | { ok: true; id: string | null }
  | { ok: false; error: string };

export interface EmailProvider {
  readonly name: string;
  send(msg: EmailMessage): Promise<SendResult>;
}
