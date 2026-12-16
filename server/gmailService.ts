import type { GmailMessageDetail, GmailMessageSummary } from '../src/types/portfolio.ts';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
const SAFE_GMAIL_ID_REGEX = /^[a-zA-Z0-9_-]{3,80}$/;

interface GmailHeader {
  name?: string;
  value?: string;
}

interface GmailMessagePart {
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: {
    data?: string;
    size?: number;
  };
  parts?: GmailMessagePart[];
}

interface GmailApiMessage {
  id?: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
  payload?: GmailMessagePart;
}

function sanitizeHeaderValue(value: string): string {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function encodeRfc2047IfNeeded(text: string): string {
  const clean = sanitizeHeaderValue(text);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${Buffer.from(clean, 'utf8').toString('base64')}?=`;
}

function decodeBase64Url(data?: string): string {
  if (!data) return '';
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(padded, 'base64').toString('utf8');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 1114111 ? String.fromCodePoint(code) : '';
    });
}

export function htmlToSafePlainText(html: string): string {
  if (!html) return '';
  const withoutScripts = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<head\b[^<]*(?:(?!<\/head>)<[^<]*)*<\/head>/gi, ' ');
  const withBreaks = withoutScripts
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '• ');
  const stripped = withBreaks.replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(stripped)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getHeader(headers: GmailHeader[] | undefined, name: string): string {
  if (!Array.isArray(headers)) return '';
  const target = name.toLowerCase();
  const hit = headers.find((h) => (h.name || '').toLowerCase() === target);
  return (hit?.value || '').trim();
}

function extractBodyFromPart(part?: GmailMessagePart): { plain: string; html: string } {
  if (!part) return { plain: '', html: '' };
  const mime = (part.mimeType || '').toLowerCase();
  if (mime === 'text/plain' && part.body?.data) {
    return { plain: decodeBase64Url(part.body.data), html: '' };
  }
  if (mime === 'text/html' && part.body?.data) {
    return { plain: '', html: decodeBase64Url(part.body.data) };
  }
  let plain = '';
  let html = '';
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      const res = extractBodyFromPart(child);
      if (!plain && res.plain) plain = res.plain;
      if (!html && res.html) html = res.html;
      if (plain) break;
    }
  }
  if (!plain && !html && part.body?.data) {
    plain = decodeBase64Url(part.body.data);
  }
  return { plain, html };
}

function mapSummary(msg: GmailApiMessage): GmailMessageSummary {
  const headers = msg.payload?.headers;
  const labels = Array.isArray(msg.labelIds) ? msg.labelIds : [];
  return {
    id: msg.id || '',
    threadId: msg.threadId || '',
    labelIds: labels,
    snippet: decodeHtmlEntities(msg.snippet || ''),
    from: getHeader(headers, 'From'),
    to: getHeader(headers, 'To'),
    replyTo: getHeader(headers, 'Reply-To') || undefined,
    subject: getHeader(headers, 'Subject') || '(No Subject)',
    date: getHeader(headers, 'Date'),
    messageIdHeader: getHeader(headers, 'Message-ID') || undefined,
    unread: labels.includes('UNREAD'),
  };
}

export async function verifyGmailAccessToken(
  accessToken: string
): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
  if (!accessToken || accessToken.length < 20) {
    return { ok: false, status: 401, error: 'Missing Gmail OAuth access token.' };
  }
  try {
    const res = await fetch(`${GMAIL_API_BASE}/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return {
        ok: false,
        status: res.status === 401 || res.status === 403 ? res.status : 502,
        error:
          errJson.error?.message ||
          'Gmail authorization expired or rejected. Please reconnect Gmail with Google.',
      };
    }
    const profile = (await res.json()) as { emailAddress?: string };
    return { ok: true, email: (profile.emailAddress || '').toLowerCase() };
  } catch {
    return { ok: false, status: 502, error: 'Unable to reach Gmail API right now.' };
  }
}

export async function listGmailMessages(params: {
  accessToken: string;
  box: 'inbox' | 'sent' | 'all';
  q?: string;
  maxResults?: number;
}): Promise<GmailMessageSummary[]> {
  const query = new URLSearchParams();
  const limit = Math.min(25, Math.max(1, params.maxResults || 15));
  query.set('maxResults', String(limit));
  if (params.box === 'inbox') {
    query.append('labelIds', 'INBOX');
  } else if (params.box === 'sent') {
    query.append('labelIds', 'SENT');
  }
  if (params.q && params.q.trim()) {
    query.set('q', params.q.trim().slice(0, 150));
  }

  const listRes = await fetch(`${GMAIL_API_BASE}/messages?${query.toString()}`, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
    signal: AbortSignal.timeout(9000),
  });
  if (!listRes.ok) {
    const errBody = (await listRes.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(errBody.error?.message || `Gmail list failed (${listRes.status})`);
  }

  const listData = (await listRes.json()) as { messages?: Array<{ id: string }> };
  const refs = Array.isArray(listData.messages) ? listData.messages.slice(0, limit) : [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (ref) => {
      if (!SAFE_GMAIL_ID_REGEX.test(ref.id)) return null;
      const metaParams = new URLSearchParams({ format: 'metadata' });
      for (const hdr of ['From', 'To', 'Reply-To', 'Subject', 'Date', 'Message-ID']) {
        metaParams.append('metadataHeaders', hdr);
      }
      const res = await fetch(
        `${GMAIL_API_BASE}/messages/${encodeURIComponent(ref.id)}?${metaParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${params.accessToken}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!res.ok) return null;
      const item = (await res.json()) as GmailApiMessage;
      return mapSummary(item);
    })
  );

  return details.filter((item): item is GmailMessageSummary => item !== null);
}

export async function getGmailMessageDetail(
  accessToken: string,
  messageId: string
): Promise<GmailMessageDetail> {
  if (!SAFE_GMAIL_ID_REGEX.test(messageId)) {
    throw new Error('Invalid Gmail message identifier.');
  }
  const res = await fetch(
    `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}?format=full`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(9000),
    }
  );
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(errBody.error?.message || `Failed to load Gmail message (${res.status})`);
  }
  const msg = (await res.json()) as GmailApiMessage;
  const summary = mapSummary(msg);
  const { plain, html } = extractBodyFromPart(msg.payload);
  const bodyText = (plain.trim() || htmlToSafePlainText(html) || summary.snippet || '').trim();
  return {
    ...summary,
    bodyText,
  };
}

export function buildRawMimeMessage(params: {
  from: string;
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
  inReplyTo?: string;
  references?: string;
}): string {
  const headers: string[] = [
    `From: ${sanitizeHeaderValue(params.from)}`,
    `To: ${sanitizeHeaderValue(params.to)}`,
    `Subject: ${encodeRfc2047IfNeeded(params.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
  ];
  if (params.replyTo) {
    headers.push(`Reply-To: ${sanitizeHeaderValue(params.replyTo)}`);
  }
  if (params.inReplyTo) {
    const refVal = sanitizeHeaderValue(params.inReplyTo);
    headers.push(`In-Reply-To: ${refVal}`);
    headers.push(`References: ${sanitizeHeaderValue(params.references || refVal)}`);
  }
  const encodedBody = Buffer.from(String(params.body || ''), 'utf8').toString('base64');
  const wrappedBody = encodedBody.replace(/.{1,76}/g, '$&\r\n').trimEnd();
  const rfc2822 = `${headers.join('\r\n')}\r\n\r\n${wrappedBody}`;
  return Buffer.from(rfc2822, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function sendEmailViaGmailApi(params: {
  accessToken: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
  threadId?: string;
  inReplyToMessageId?: string;
}): Promise<{ id: string; threadId: string }> {
  const raw = buildRawMimeMessage({
    from: params.from,
    to: params.to,
    subject: params.subject,
    body: params.body,
    replyTo: params.replyTo,
    inReplyTo: params.inReplyToMessageId,
  });

  const payload: { raw: string; threadId?: string } = { raw };
  if (params.threadId && SAFE_GMAIL_ID_REGEX.test(params.threadId)) {
    payload.threadId = params.threadId;
  }

  const res = await fetch(`${GMAIL_API_BASE}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(errBody.error?.message || `Gmail send failed (${res.status})`);
  }

  const sent = (await res.json()) as { id?: string; threadId?: string };
  return {
    id: sent.id || '',
    threadId: sent.threadId || params.threadId || '',
  };
}
