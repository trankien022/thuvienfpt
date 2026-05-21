type LayoutInput = {
  title: string;
  preheader?: string;
  intro: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footer?: string;
};

const APP_NAME = 'Thư Viện FPT';
const APP_URL = process.env.AUTH_URL ?? 'http://localhost:3000';

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderLayout(input: LayoutInput): string {
  const cta = input.ctaUrl && input.ctaLabel
    ? `<a href="${input.ctaUrl}" style="display:inline-block;background:#2563EB;color:#FFFFFF;padding:12px 22px;border-radius:10px;font-weight:600;text-decoration:none;font-size:14px;">${escapeHtml(input.ctaLabel)}</a>`
    : '';
  const preheader = input.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(input.preheader)}</div>`
    : '';
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:-apple-system,Segoe UI,sans-serif;color:#334155;">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8FAFC;">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
<tr><td style="padding:24px 28px;border-bottom:1px solid #E2E8F0;">
<a href="${APP_URL}" style="text-decoration:none;color:#2563EB;font-weight:700;font-size:16px;">📚 ${APP_NAME}</a>
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 12px;color:#0F172A;font-size:22px;line-height:30px;font-weight:700;">${escapeHtml(input.title)}</h1>
<p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:22px;">${input.intro}</p>
<div style="color:#334155;font-size:14px;line-height:22px;">${input.body}</div>
${cta ? `<div style="margin-top:24px;">${cta}</div>` : ''}
</td></tr>
<tr><td style="padding:20px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;color:#64748B;font-size:12px;line-height:18px;">
${input.footer ?? `Bạn nhận được email này vì có hoạt động trên tài khoản tại ${APP_NAME}.<br>Truy cập <a href="${APP_URL}" style="color:#2563EB;">${APP_URL}</a> để xem chi tiết.`}
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export function appUrl(path: string): string {
  return `${APP_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : '/' + path}`;
}

export function formatVN(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
