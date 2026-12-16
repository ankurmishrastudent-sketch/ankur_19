import crypto from 'crypto';
import type express from 'express';
import fs from 'fs';
import type {
  SpamBlockedEvent,
  SpamProtectionMode,
  SpamProtectionPublicConfig,
  SpamProtectionStats,
} from '../src/types/portfolio.ts';

export interface SpamCheckPayload {
  recaptchaToken?: unknown;
  challengeToken?: unknown;
  challengeAnswer?: unknown;
  websiteHp?: unknown;
}

interface StoredSpamStats {
  totalBlocked: number;
  byReason: Record<string, number>;
  recentEvents: SpamBlockedEvent[];
}

const usedNonces = new Set<string>();
const ipSubmissionWindows = new Map<string, number[]>();
const recentSubmissionHashes = new Map<string, number>();

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_SUBMISSIONS = 12;
const CHALLENGE_TTL_MS = 15 * 60 * 1000;
const MIN_HUMAN_FILL_MS = 900;

function isPlaceholder(val: string): boolean {
  const lower = val.toLowerCase();
  return !val || lower.startsWith('my_') || lower.includes('your_') || lower === 'changeme';
}

export function getSpamProtectionPublicConfig(): SpamProtectionPublicConfig {
  const siteKey = (process.env.RECAPTCHA_SITE_KEY || process.env.VITE_RECAPTCHA_SITE_KEY || '').trim();
  const secretKey = (process.env.RECAPTCHA_SECRET_KEY || '').trim();
  const envMode = (process.env.RECAPTCHA_MODE || 'v2').trim().toLowerCase();
  const googleConfigured = !isPlaceholder(siteKey) && !isPlaceholder(secretKey);

  const mode: SpamProtectionMode = googleConfigured
    ? envMode === 'v3'
      ? 'google_v3'
      : 'google_v2'
    : 'builtin';

  return {
    enabled: true,
    mode,
    siteKey: googleConfigured ? siteKey : null,
    googleRecaptchaConfigured: googleConfigured,
  };
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function readSpamStats(statsFile: string): StoredSpamStats {
  try {
    const raw = fs.readFileSync(statsFile, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredSpamStats>;
    return {
      totalBlocked: typeof parsed.totalBlocked === 'number' ? parsed.totalBlocked : 0,
      byReason: parsed.byReason && typeof parsed.byReason === 'object' ? parsed.byReason : {},
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents : [],
    };
  } catch {
    return { totalBlocked: 0, byReason: {}, recentEvents: [] };
  }
}

function recordBlockedSpam(statsFile: string, endpoint: string, reason: string): void {
  const current = readSpamStats(statsFile);
  current.totalBlocked += 1;
  current.byReason[reason] = (current.byReason[reason] || 0) + 1;
  current.recentEvents = [
    {
      id: `spm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      endpoint,
      reason,
      createdAt: new Date().toISOString(),
    },
    ...current.recentEvents,
  ].slice(0, 30);

  try {
    fs.writeFileSync(statsFile, JSON.stringify(current, null, 2), 'utf8');
  } catch {
    // Ignore stats persistence failure
  }
}

export function buildSpamProtectionStats(statsFile: string): SpamProtectionStats {
  const cfg = getSpamProtectionPublicConfig();
  const siteKey = (process.env.RECAPTCHA_SITE_KEY || process.env.VITE_RECAPTCHA_SITE_KEY || '').trim();
  const secretKey = (process.env.RECAPTCHA_SECRET_KEY || '').trim();
  const stats = readSpamStats(statsFile);

  return {
    mode: cfg.mode,
    googleRecaptchaConfigured: cfg.googleRecaptchaConfigured,
    siteKeyConfigured: !isPlaceholder(siteKey),
    secretKeyConfigured: !isPlaceholder(secretKey),
    totalBlocked: stats.totalBlocked,
    byReason: stats.byReason,
    recentEvents: stats.recentEvents,
  };
}

export function createSpamChallenge(secret: string): {
  prompt: string;
  challengeToken: string;
  expiresInSeconds: number;
} {
  const a = crypto.randomInt(2, 10);
  const b = crypto.randomInt(1, 10);
  const expected = String(a + b);
  const nonce = crypto.randomBytes(8).toString('hex');
  const issuedAt = Date.now();
  const answerHmac = crypto
    .createHmac('sha256', secret)
    .update(`${nonce}:${expected}`)
    .digest('hex');

  const payloadB64 = Buffer.from(
    JSON.stringify({ nonce, issuedAt, answerHmac }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');

  return {
    prompt: `${a} + ${b} = ?`,
    challengeToken: `${payloadB64}.${sig}`,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  };
}

function verifyChallengeToken(params: {
  secret: string;
  challengeToken: string;
  challengeAnswer: string;
  requireAnswer: boolean;
}): { ok: true } | { ok: false; reason: string; error: string } {
  const parts = params.challengeToken.split('.');
  if (parts.length !== 2) {
    return {
      ok: false,
      reason: 'invalid_challenge_token',
      error: 'Please complete the human verification check before submitting.',
    };
  }
  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', params.secret)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {
      ok: false,
      reason: 'tampered_challenge',
      error: 'Verification check failed. Please refresh the check and try again.',
    };
  }

  let parsed: { nonce?: string; issuedAt?: number; answerHmac?: string };
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return {
      ok: false,
      reason: 'malformed_challenge',
      error: 'Verification token was malformed. Please try again.',
    };
  }

  const nonce = typeof parsed.nonce === 'string' ? parsed.nonce : '';
  const issuedAt = typeof parsed.issuedAt === 'number' ? parsed.issuedAt : 0;
  const answerHmac = typeof parsed.answerHmac === 'string' ? parsed.answerHmac : '';
  if (!nonce || !issuedAt || !answerHmac) {
    return {
      ok: false,
      reason: 'incomplete_challenge',
      error: 'Verification check is incomplete. Please try again.',
    };
  }

  const elapsed = Date.now() - issuedAt;
  if (elapsed > CHALLENGE_TTL_MS) {
    return {
      ok: false,
      reason: 'expired_challenge',
      error: 'Verification check expired. Please solve the refreshed check and submit again.',
    };
  }
  if (elapsed < MIN_HUMAN_FILL_MS) {
    return {
      ok: false,
      reason: 'submitted_too_fast',
      error: 'Please take a moment to review the form before submitting.',
    };
  }
  if (usedNonces.has(nonce)) {
    return {
      ok: false,
      reason: 'replay_blocked',
      error: 'Verification check was already used. Please complete the refreshed check.',
    };
  }

  if (params.requireAnswer) {
    const cleanAns = params.challengeAnswer.trim();
    if (!cleanAns) {
      return {
        ok: false,
        reason: 'missing_captcha_answer',
        error: 'Please complete the "I am not a robot" verification before submitting.',
      };
    }
    const candidateHmac = crypto
      .createHmac('sha256', params.secret)
      .update(`${nonce}:${cleanAns}`)
      .digest('hex');
    const candBuf = Buffer.from(candidateHmac, 'hex');
    const storedBuf = Buffer.from(answerHmac, 'hex');
    if (candBuf.length !== storedBuf.length || !crypto.timingSafeEqual(candBuf, storedBuf)) {
      return {
        ok: false,
        reason: 'wrong_captcha_answer',
        error: 'Incorrect verification answer. Please check the math answer and try again.',
      };
    }
  }

  usedNonces.add(nonce);
  if (usedNonces.size > 5000) {
    usedNonces.clear();
  }
  return { ok: true };
}

async function verifyGoogleRecaptchaToken(params: {
  token: string;
  secretKey: string;
  mode: SpamProtectionMode;
  remoteIp: string;
  expectedAction: string;
}): Promise<{ ok: true } | { ok: false; reason: string; error: string }> {
  if (!params.token) {
    return {
      ok: false,
      reason: 'missing_recaptcha',
      error: 'Please complete the Google reCAPTCHA check before submitting.',
    };
  }

  try {
    const body = new URLSearchParams({
      secret: params.secretKey,
      response: params.token,
      remoteip: params.remoteIp,
    });
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'recaptcha_service_error',
        error: 'Unable to reach Google reCAPTCHA verification service. Please retry shortly.',
      };
    }
    const data = (await res.json()) as {
      success?: boolean;
      score?: number;
      action?: string;
    };
    if (!data.success) {
      return {
        ok: false,
        reason: 'recaptcha_rejected',
        error: 'reCAPTCHA verification failed. Please retry the verification check.',
      };
    }
    if (params.mode === 'google_v3') {
      if (typeof data.score === 'number' && data.score < 0.5) {
        return {
          ok: false,
          reason: 'recaptcha_low_score',
          error: 'Automated submission detected by reCAPTCHA. Please try again later.',
        };
      }
      if (data.action && params.expectedAction && data.action !== params.expectedAction) {
        return {
          ok: false,
          reason: 'recaptcha_action_mismatch',
          error: 'reCAPTCHA action mismatch. Please reload and try again.',
        };
      }
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: 'recaptcha_timeout',
      error: 'Google reCAPTCHA verification timed out. Please try again.',
    };
  }
}

function detectHeuristicSpam(textFields: string[]): string | null {
  const combined = textFields.join('\n').trim();
  if (!combined) return null;

  const urls = combined.match(/https?:\/\/[^\s]+/gi) || [];
  if (urls.length > 3) {
    return 'excessive_links';
  }

  const spamPhrases = [
    /\b(buy\s+viagra|cialis|casino\s+bonus|crypto\s+doubler|guaranteed\s+roi)\b/i,
    /\b(seo\s+backlinks?|rank\s+#1\s+on\s+google|bulk\s+email\s+marketing)\b/i,
    /\b(claim\s+your\s+prize|urgent\s+wire\s+transfer|telegram\s+me\s+at)\b/i,
  ];
  if (spamPhrases.some((rx) => rx.test(combined))) {
    return 'spam_keywords';
  }

  if (/(.)\1{18,}/.test(combined)) {
    return 'repetitive_characters';
  }

  return null;
}

export async function enforceSpamProtection(params: {
  req: express.Request;
  statsFile: string;
  secret: string;
  endpoint: string;
  action: string;
  payload: SpamCheckPayload;
  textFields: string[];
  requireInteractive?: boolean;
}): Promise<
  | { ok: true }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const clientIp = getClientIp(params.req);
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;

  // 1. Sliding-window rate limit per IP
  const recent = (ipSubmissionWindows.get(clientIp) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_MAX_SUBMISSIONS) {
    const oldest = recent[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    recordBlockedSpam(params.statsFile, params.endpoint, 'rate_limited');
    return {
      ok: false,
      status: 429,
      retryAfterSeconds,
      error: `Too many form submissions. Please wait ${retryAfterSeconds} seconds and try again.`,
    };
  }

  // 2. Honeypot field check (hidden field must stay blank)
  const hp = typeof params.payload.websiteHp === 'string' ? params.payload.websiteHp.trim() : '';
  if (hp) {
    recordBlockedSpam(params.statsFile, params.endpoint, 'honeypot_triggered');
    return {
      ok: false,
      status: 400,
      error: 'Submission could not be verified. Please refresh the page and try again.',
    };
  }

  // 3. Heuristic spam & link-flooding check
  const heuristic = detectHeuristicSpam(params.textFields);
  if (heuristic) {
    recordBlockedSpam(params.statsFile, params.endpoint, heuristic);
    return {
      ok: false,
      status: 400,
      error: 'Message flagged by spam protection (excessive links or promotional spam patterns).',
    };
  }

  // 4. Duplicate payload flood check (same IP + content within 2 minutes)
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${params.endpoint}:${clientIp}:${params.textFields.join('|').toLowerCase()}`)
    .digest('hex');
  const prevAt = recentSubmissionHashes.get(fingerprint);
  if (prevAt && now - prevAt < 120_000) {
    recordBlockedSpam(params.statsFile, params.endpoint, 'duplicate_submission');
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: 60,
      error: 'This exact message was already submitted moments ago.',
    };
  }

  // 5. Google reCAPTCHA OR Built-In Cryptographic Human Verification
  const cfg = getSpamProtectionPublicConfig();
  if (cfg.googleRecaptchaConfigured) {
    const recaptchaToken =
      typeof params.payload.recaptchaToken === 'string' ? params.payload.recaptchaToken.trim() : '';
    const secretKey = (process.env.RECAPTCHA_SECRET_KEY || '').trim();
    const result = await verifyGoogleRecaptchaToken({
      token: recaptchaToken,
      secretKey,
      mode: cfg.mode,
      remoteIp: clientIp,
      expectedAction: params.action,
    });
    if (!result.ok) {
      recordBlockedSpam(params.statsFile, params.endpoint, result.reason);
      return { ok: false, status: 400, error: result.error };
    }
  } else {
    const challengeToken =
      typeof params.payload.challengeToken === 'string' ? params.payload.challengeToken.trim() : '';
    const challengeAnswer =
      typeof params.payload.challengeAnswer === 'string' ||
      typeof params.payload.challengeAnswer === 'number'
        ? String(params.payload.challengeAnswer)
        : '';

    const check = verifyChallengeToken({
      secret: params.secret,
      challengeToken,
      challengeAnswer,
      requireAnswer: params.requireInteractive !== false,
    });
    if (!check.ok) {
      recordBlockedSpam(params.statsFile, params.endpoint, check.reason);
      return { ok: false, status: 400, error: check.error };
    }
  }

  // Record accepted submission timestamp and fingerprint
  recent.push(now);
  ipSubmissionWindows.set(clientIp, recent);
  if (ipSubmissionWindows.size > 2000) {
    for (const [k, list] of ipSubmissionWindows.entries()) {
      if (list.every((ts) => ts <= cutoff)) ipSubmissionWindows.delete(k);
    }
  }
  recentSubmissionHashes.set(fingerprint, now);
  if (recentSubmissionHashes.size > 1000) {
    for (const [k, ts] of recentSubmissionHashes.entries()) {
      if (now - ts >= 120_000) recentSubmissionHashes.delete(k);
    }
  }

  return { ok: true };
}
