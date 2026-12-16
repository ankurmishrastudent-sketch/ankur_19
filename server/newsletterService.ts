import crypto from 'crypto';
import type { NewsletterCategory, NewsletterSubscriber } from '../src/types/portfolio.ts';

export function normalizeSubscriberRecord(
  raw: Partial<NewsletterSubscriber> & { email: string; id: string; createdAt: string }
): NewsletterSubscriber {
  return {
    id: raw.id,
    email: String(raw.email || '').trim().toLowerCase(),
    name: raw.name ? String(raw.name).trim() : undefined,
    status: raw.status === 'unsubscribed' ? 'unsubscribed' : 'subscribed',
    consent: typeof raw.consent === 'boolean' ? raw.consent : true,
    consentAt: raw.consentAt || raw.createdAt,
    unsubscribedAt: raw.unsubscribedAt,
    source: raw.source || 'homepage',
    welcomeSent: typeof raw.welcomeSent === 'boolean' ? raw.welcomeSent : undefined,
    welcomeSentAt: raw.welcomeSentAt,
    welcomeProvider: raw.welcomeProvider,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function createUnsubscribeToken(email: string, secret: string): string {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const payload = Buffer.from(cleanEmail, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const email = Buffer.from(payload, 'base64url').toString('utf8').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch {
    return null;
  }
}

export function isBrevoConfigured(): boolean {
  const key = (process.env.BREVO_API_KEY || '').trim();
  return Boolean(key && key.length >= 12 && !key.startsWith('MY_'));
}

export function getBrevoSenderEmail(fallbackOwnerEmail: string): string {
  const configured = (process.env.BREVO_SENDER_EMAIL || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured) ? configured : fallbackOwnerEmail;
}

export async function sendEmailViaBrevo(params: {
  to: string;
  toName?: string;
  senderEmail: string;
  senderName: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ sent: boolean; messageId?: string; errorReason?: string }> {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  if (!isBrevoConfigured()) {
    return { sent: false, errorReason: 'brevo_not_configured' };
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6500),
      body: JSON.stringify({
        sender: {
          name: params.senderName,
          email: params.senderEmail,
        },
        to: [
          {
            email: params.to,
            ...(params.toName ? { name: params.toName } : {}),
          },
        ],
        replyTo: {
          email: params.replyTo || params.senderEmail,
          name: params.senderName,
        },
        subject: params.subject,
        textContent: params.text,
        htmlContent: params.html,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      messageId?: string;
      message?: string;
      code?: string;
    };

    if (!res.ok) {
      return {
        sent: false,
        errorReason: data.message || `Brevo API error (${res.status})`,
      };
    }

    return {
      sent: true,
      messageId: data.messageId,
    };
  } catch (err) {
    return {
      sent: false,
      errorReason: err instanceof Error ? err.message : 'Brevo network timeout',
    };
  }
}

function escapeHtmlSafe(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CATEGORY_LABELS: Record<NewsletterCategory, string> = {
  custom: 'Newsletter & Announcement',
  project: 'New Project Update',
  certificate: 'Certificate & Course Update',
  achievement: 'Achievement & Milestone',
  portfolio_update: 'Portfolio Update',
};

export function buildWelcomeEmailContent(params: {
  ownerName: string;
  ownerEmail: string;
  subscriberName?: string;
  subscriberEmail: string;
  unsubscribeUrl: string;
  siteUrl: string;
}): { subject: string; text: string; html: string } {
  const greetingName = params.subscriberName?.trim() || 'there';
  const subject = `Welcome to ${params.ownerName}’s Portfolio Updates`;
  const text = [
    `Hi ${greetingName},`,
    '',
    `Thank you for subscribing to ${params.ownerName}’s newsletter & portfolio updates!`,
    'You will occasionally receive genuine updates on new projects, Harvard & IIM Udaipur learning milestones, blog articles, and portfolio announcements.',
    '',
    `Explore Portfolio: ${params.siteUrl}`,
    `Contact Email: ${params.ownerEmail}`,
    '',
    `You subscribed with your consent at ${params.siteUrl}.`,
    `To unsubscribe anytime with one click, open: ${params.unsubscribeUrl}`,
  ].join('\n');

  const html = `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;border:1px solid #cbd5e1;border-radius:14px;background:#ffffff;color:#0B1221;">
    <p style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#1D4ED8;margin:0 0 8px;">${escapeHtmlSafe(params.ownerName)} · Portfolio Newsletter</p>
    <h2 style="margin:0 0 14px;font-size:22px;color:#0B1221;">Welcome, ${escapeHtmlSafe(greetingName)}!</h2>
    <p style="font-size:14px;line-height:1.65;color:#334155;margin:0 0 14px;">
      Thank you for subscribing to <strong>${escapeHtmlSafe(params.ownerName)}</strong>’s portfolio newsletter.
      You will receive curated updates on new projects, learning milestones, published articles, and portfolio announcements.
    </p>
    <div style="margin:20px 0;">
      <a href="${escapeHtmlSafe(params.siteUrl)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#1D4ED8;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Visit Portfolio</a>
    </div>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:22px 0;" />
    <p style="font-size:11px;line-height:1.6;color:#64748b;margin:0;">
      Sent from ${escapeHtmlSafe(params.ownerEmail)} because you opted in on ${escapeHtmlSafe(params.siteUrl)}.<br/>
      Don’t want these emails anymore? <a href="${escapeHtmlSafe(params.unsubscribeUrl)}" style="color:#1D4ED8;">Unsubscribe with one click</a>.
    </p>
  </div>`;

  return { subject, text, html };
}

export function buildCampaignEmailContent(params: {
  ownerName: string;
  ownerEmail: string;
  category: NewsletterCategory;
  subject: string;
  body: string;
  unsubscribeUrl: string;
  siteUrl: string;
}): { subject: string; text: string; html: string } {
  const badge = CATEGORY_LABELS[params.category] || 'Portfolio Update';
  const text = [
    `${params.ownerName} — ${badge}`,
    '',
    params.body.trim(),
    '',
    '---',
    `Sent by ${params.ownerName} (${params.ownerEmail})`,
    `Portfolio: ${params.siteUrl}`,
    `Unsubscribe anytime: ${params.unsubscribeUrl}`,
  ].join('\n');

  const htmlBody = escapeHtmlSafe(params.body.trim()).replace(/\n/g, '<br/>');
  const html = `<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;border:1px solid #cbd5e1;border-radius:14px;background:#ffffff;color:#0B1221;">
    <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#1D4ED8;margin:0 0 8px;">${escapeHtmlSafe(params.ownerName)} · ${escapeHtmlSafe(badge)}</p>
    <h2 style="margin:0 0 16px;font-size:21px;line-height:1.35;color:#0B1221;">${escapeHtmlSafe(params.subject)}</h2>
    <div style="font-size:14px;line-height:1.7;color:#1e293b;margin:0 0 20px;">
      ${htmlBody}
    </div>
    <div style="margin:20px 0;">
      <a href="${escapeHtmlSafe(params.siteUrl)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#1D4ED8;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Explore Portfolio Updates</a>
    </div>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:22px 0;" />
    <p style="font-size:11px;line-height:1.6;color:#64748b;margin:0;">
      Authorized sender: ${escapeHtmlSafe(params.ownerEmail)}<br/>
      You received this update because you subscribed with consent. <a href="${escapeHtmlSafe(params.unsubscribeUrl)}" style="color:#1D4ED8;">Unsubscribe anytime</a>.
    </p>
  </div>`;

  return { subject: params.subject, text, html };
}
