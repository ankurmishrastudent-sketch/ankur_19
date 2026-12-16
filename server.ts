import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_PORTFOLIO, PORTFOLIO_INTERESTS } from './src/data/defaultPortfolio.ts';
import type {
  AnalyticsSummary,
  BlockedOffender,
  CommentReportItem,
  ContactMessage,
  EmailActionMode,
  EmailHistoryItem,
  EmailSystemStatus,
  HireEnquiry,
  MeetingRequest,
  ModerationLogEntry,
  NewsletterCampaignItem,
  NewsletterCategory,
  NewsletterSubscriber,
  NewsletterSubscriberSource,
  PortfolioData,
  PortfolioVersionEntry,
  TestimonialItem,
  WeeklyVisitorBucket,
} from './src/types/portfolio.ts';
import {
  computeActorIdentity,
  isClientBlocked,
  moderatePortfolioComment,
  recordModerationLog,
  registerOffenseAndMaybeBlock,
  signAppealToken,
  verifyAppealToken,
} from './server/commentModeration.ts';
import { normalizePortfolioData } from './src/utils/portfolioNormalize.ts';
import {
  getGmailMessageDetail,
  listGmailMessages,
  sendEmailViaGmailApi,
  verifyGmailAccessToken,
} from './server/gmailService.ts';
import {
  buildCampaignEmailContent,
  buildWelcomeEmailContent,
  createUnsubscribeToken,
  getBrevoSenderEmail,
  isBrevoConfigured,
  normalizeSubscriberRecord,
  sendEmailViaBrevo,
  verifyUnsubscribeToken,
} from './server/newsletterService.ts';
import { buildResumePdfBuffer } from './server/pdfGenerator.ts';
import {
  buildSpamProtectionStats,
  createSpamChallenge,
  enforceSpamProtection,
  getSpamProtectionPublicConfig,
  type SpamCheckPayload,
} from './server/spamProtection.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const PORTFOLIO_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const PORTFOLIO_DRAFT_FILE = path.resolve(DATA_DIR, 'portfolio_draft.json');
const PORTFOLIO_VERSIONS_FILE = path.resolve(DATA_DIR, 'portfolio_versions.json');
const MESSAGES_FILE = path.resolve(DATA_DIR, 'messages.json');
const ENQUIRIES_FILE = path.resolve(DATA_DIR, 'enquiries.json');
const MEETINGS_FILE = path.resolve(DATA_DIR, 'meetings.json');
const TESTIMONIALS_FILE = path.resolve(DATA_DIR, 'testimonials.json');
const MODERATION_LOGS_FILE = path.resolve(DATA_DIR, 'moderation_logs.json');
const BLOCKED_OFFENDERS_FILE = path.resolve(DATA_DIR, 'blocked_offenders.json');
const COMMENT_REPORTS_FILE = path.resolve(DATA_DIR, 'comment_reports.json');
const NEWSLETTER_FILE = path.resolve(DATA_DIR, 'newsletter.json');
const NEWSLETTER_CAMPAIGNS_FILE = path.resolve(DATA_DIR, 'newsletter_campaigns.json');
const EMAIL_HISTORY_FILE = path.resolve(DATA_DIR, 'email_history.json');
const SPAM_STATS_FILE = path.resolve(DATA_DIR, 'spam_stats.json');
const ANALYTICS_FILE = path.resolve(DATA_DIR, 'analytics.json');
const VISITORS_FILE = path.resolve(DATA_DIR, 'visitors.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');
const DEFAULT_RESUME_FILENAME = 'Ankur_Mishra_Professional_Resume.pdf';

const SESSION_COOKIE = 'am_admin_session';
function loadSessionSecret(): string {
  const configuredSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configuredSecret) {
    if (Buffer.byteLength(configuredSecret) < 32) {
      throw new Error('ADMIN_SESSION_SECRET must contain at least 32 bytes.');
    }
    return configuredSecret;
  }

  const secretPath = path.resolve(DATA_DIR, '.session-secret');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    const storedSecret = fs.readFileSync(secretPath, 'utf8').trim();
    if (storedSecret) return storedSecret;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

  const generatedSecret = crypto.randomBytes(48).toString('base64url');
  try {
    fs.writeFileSync(secretPath, generatedSecret, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    return generatedSecret;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    return fs.readFileSync(secretPath, 'utf8').trim();
  }
}

const SESSION_SECRET = loadSessionSecret();
const SPAM_CHALLENGE_SECRET = crypto.randomBytes(32).toString('hex');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const envOwnerEmail = (process.env.OWNER_ADMIN_EMAIL || '').trim().toLowerCase();
const envGmailUser = (process.env.GMAIL_USER || '').trim().toLowerCase();
const OWNER_ADMIN_EMAIL = EMAIL_REGEX.test(envOwnerEmail)
  ? envOwnerEmail
  : EMAIL_REGEX.test(envGmailUser)
    ? envGmailUser
    : 'ankurmishrastudent@gmail.com';

interface AuthRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface OtpRecord {
  hash: string;
  expiresAt: number;
  attempts: number;
}

interface VisitorStore {
  totalVisitors: number;
  sessions: string[];
}

interface StoredCurrentWeek {
  weekKey: string;
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  sessions: string[];
  totalVisits: number;
}

interface StoredAnalytics {
  totalVisitors: number;
  sessionsByDate: Record<string, string[]>;
  pageViewsByDate: Record<string, number>;
  totalPageViews: number;
  sectionViews: Record<string, number>;
  serviceInterest: Record<string, number>;
  cvActions: {
    preview: number;
    download: number;
    open: number;
  };
  currentWeek?: StoredCurrentWeek;
  weeklyHistory?: WeeklyVisitorBucket[];
  webVitals?: {
    samples: number;
    lcpMs?: number;
    fcpMs?: number;
    cls?: number;
    ttfbMs?: number;
  };
  lastUpdatedAt: string;
}

const activeOtps = new Map<string, OtpRecord>();
const authRateLimits = new Map<string, { count: number; resetAt: number }>();
let syncCount = 0;
let lastSyncedAt = new Date().toISOString();

function getAuthRateLimit(
  req: express.Request,
  action: string,
  limit: number,
  windowMs: number
): number {
  const now = Date.now();
  for (const [key, bucket] of authRateLimits) {
    if (bucket.resetAt <= now) authRateLimits.delete(key);
  }
  const key = `${action}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
  const bucket = authRateLimits.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (authRateLimits.size >= 5000) {
      const oldestKey = authRateLimits.keys().next().value;
      if (oldestKey) authRateLimits.delete(oldestKey);
    }
    authRateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  if (bucket.count >= limit) return Math.ceil((bucket.resetAt - now) / 1000);
  bucket.count += 1;
  return 0;
}

function hashOtp(code: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(code).digest('hex');
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(val: string): string {
  const safe = String(val || '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d || 1} ${MONTHS_SHORT[(m || 1) - 1] || ''}`;
}

function getCurrentIstWeekInfo(now = new Date()): {
  todayIst: string;
  weekStart: string;
  weekEnd: string;
  weekKey: string;
  weekLabel: string;
} {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const todayIst = ist.toISOString().slice(0, 10);
  const dayOfWeek = ist.getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;

  const startMs = Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate() - daysSinceMonday
  );
  const endMs = startMs + 6 * 86400_000;

  const weekStart = new Date(startMs).toISOString().slice(0, 10);
  const weekEnd = new Date(endMs).toISOString().slice(0, 10);
  const yearEnd = weekEnd.slice(0, 4);
  const weekKey = `${weekStart}_to_${weekEnd}`;
  const weekLabel = `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)} ${yearEnd}`;
  return { todayIst, weekStart, weekEnd, weekKey, weekLabel };
}

function todayKey(): string {
  return getCurrentIstWeekInfo().todayIst;
}

async function dispatchEmailNotification(params: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html?: string;
  inReplyTo?: string;
  references?: string;
  fields?: Record<string, string>;
  referer?: string;
}): Promise<{ sent: boolean; provider: string; errorReason?: string }> {
  let smtpErrorReason: string | undefined;

  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || OWNER_ADMIN_EMAIL).trim();
  const rawPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
  const smtpPass = process.env.SMTP_PASS ? rawPass : rawPass.replace(/\s+/g, '');
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const usingDefaultGmailAppPass =
    !process.env.SMTP_HOST && !process.env.SMTP_PASS && smtpHost === 'smtp.gmail.com';
  const isValidGmailAppPassFormat = /^[a-z]{16}$/i.test(smtpPass);

  if (smtpUser && smtpPass && usingDefaultGmailAppPass && !isValidGmailAppPassFormat) {
    smtpErrorReason = 'gmail_app_password_required';
  } else if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: (Number(process.env.SMTP_PORT) || 465) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 6000,
        greetingTimeout: 6000,
      });

      const cleanInReplyTo = params.inReplyTo?.replace(/[\r\n]+/g, ' ').trim();
      const cleanReferences = params.references?.replace(/[\r\n]+/g, ' ').trim();
      await transporter.sendMail({
        from: `"Ankur Mishra Portfolio" <${smtpUser}>`,
        to: params.to,
        replyTo: params.replyTo || params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
        ...(cleanInReplyTo ? { inReplyTo: cleanInReplyTo, references: cleanReferences || cleanInReplyTo } : {}),
      });
      return { sent: true, provider: 'gmail_smtp' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP error';
      if (msg.includes('534-5.7.9') || msg.includes('Application-specific password')) {
        smtpErrorReason = 'gmail_app_password_required';
      } else if (msg.includes('535-5.7.8') || msg.includes('BadCredentials') || msg.includes('EAUTH')) {
        smtpErrorReason = 'gmail_auth_rejected';
      } else {
        smtpErrorReason = 'smtp_failed';
      }
    }
  }

  if (isBrevoConfigured()) {
    const brevoResult = await sendEmailViaBrevo({
      to: params.to,
      senderEmail: getBrevoSenderEmail(OWNER_ADMIN_EMAIL),
      senderName: 'Ankur Mishra Portfolio',
      replyTo: params.replyTo || OWNER_ADMIN_EMAIL,
      subject: params.subject,
      text: params.text,
      html:
        params.html ||
        `<div style="font-family:sans-serif;max-width:600px;padding:24px;color:#0B1221;">${escapeHtml(params.text).replace(/\n/g, '<br/>')}</div>`,
    });
    if (brevoResult.sent) return { sent: true, provider: 'brevo' };
    if (!smtpErrorReason && brevoResult.errorReason) {
      smtpErrorReason = brevoResult.errorReason;
    }
  }

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey && resendKey.startsWith('re_')) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Portfolio <onboarding@resend.dev>',
          to: [params.to],
          reply_to: params.replyTo || params.to,
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      if (resendRes.ok) return { sent: true, provider: 'resend' };
    } catch {
      // Fallback below
    }
  }

  try {
    const fsRes = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(params.to)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Referer: params.referer || process.env.APP_URL || 'https://ankurmishra.portfolio/',
        },
        signal: AbortSignal.timeout(2200),
        body: JSON.stringify({
          ...params.fields,
          _subject: params.subject,
          _template: 'table',
          _captcha: 'false',
        }),
      }
    );
    if (fsRes.ok) {
      const fsData = (await fsRes.json()) as { success?: string | boolean };
      if (fsData.success === 'true' || fsData.success === true) {
        return { sent: true, provider: 'formsubmit' };
      }
    }
  } catch {
    // Email delivery unavailable
  }

  return {
    sent: false,
    provider: 'unconfigured',
    errorReason: smtpErrorReason || 'server_smtp_not_configured',
  };
}

function getRequestAppOrigin(req: express.Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (/^https?:\/\/[^/\s]+/i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const proto = protoHeader === 'http' ? 'http' : 'https';
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (hostHeader && /^[a-zA-Z0-9.:-]+$/.test(hostHeader)) {
    return `${proto}://${hostHeader}`;
  }
  return 'https://ankur-mishra-portfolio.ai.studio';
}

function readNewsletterSubscribers(): NewsletterSubscriber[] {
  const rawList = readJsonArray<
    Partial<NewsletterSubscriber> & { email: string; id: string; createdAt: string }
  >(NEWSLETTER_FILE);
  return rawList.map((item) => normalizeSubscriberRecord(item));
}

async function dispatchDirectSubscriberEmail(params: {
  to: string;
  toName?: string;
  subject: string;
  text: string;
  html: string;
  gmailAccessToken?: string;
  preferProvider?: 'brevo' | 'gmail_api' | 'gmail_smtp' | 'resend';
}): Promise<{
  sent: boolean;
  provider: 'brevo' | 'gmail_api' | 'gmail_smtp' | 'resend' | 'logged';
  errorReason?: string;
}> {
  const ownerName = 'Ankur Mishra';
  const brevoSender = getBrevoSenderEmail(OWNER_ADMIN_EMAIL);

  const tryBrevo = async () => {
    if (!isBrevoConfigured()) return null;
    const res = await sendEmailViaBrevo({
      to: params.to,
      toName: params.toName,
      senderEmail: brevoSender,
      senderName: ownerName,
      replyTo: OWNER_ADMIN_EMAIL,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return res.sent
      ? { sent: true as const, provider: 'brevo' as const }
      : { sent: false as const, provider: 'brevo' as const, errorReason: res.errorReason };
  };

  const tryGmailApi = async () => {
    if (!params.gmailAccessToken) return null;
    try {
      await sendEmailViaGmailApi({
        accessToken: params.gmailAccessToken,
        from: `${ownerName} <${OWNER_ADMIN_EMAIL}>`,
        to: params.to,
        replyTo: OWNER_ADMIN_EMAIL,
        subject: params.subject,
        body: params.text,
      });
      return { sent: true as const, provider: 'gmail_api' as const };
    } catch (err) {
      return {
        sent: false as const,
        provider: 'gmail_api' as const,
        errorReason: err instanceof Error ? err.message : 'Gmail API send failed',
      };
    }
  };

  const trySmtp = async () => {
    const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || OWNER_ADMIN_EMAIL).trim();
    const rawPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
    const smtpPass = process.env.SMTP_PASS ? rawPass : rawPass.replace(/\s+/g, '');
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const usingDefaultGmailAppPass =
      !process.env.SMTP_HOST && !process.env.SMTP_PASS && smtpHost === 'smtp.gmail.com';
    const isValidGmailAppPassFormat = /^[a-z]{16}$/i.test(smtpPass);
    if (!smtpUser || !smtpPass || (usingDefaultGmailAppPass && !isValidGmailAppPassFormat)) {
      return null;
    }
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: (Number(process.env.SMTP_PORT) || 465) === 465,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 6000,
        greetingTimeout: 6000,
      });
      await transporter.sendMail({
        from: `"${ownerName}" <${smtpUser}>`,
        to: params.to,
        replyTo: OWNER_ADMIN_EMAIL,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      return { sent: true as const, provider: 'gmail_smtp' as const };
    } catch (err) {
      return {
        sent: false as const,
        provider: 'gmail_smtp' as const,
        errorReason: err instanceof Error ? err.message : 'SMTP error',
      };
    }
  };

  const tryResend = async () => {
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    if (!resendKey || !resendKey.startsWith('re_')) return null;
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || `${ownerName} <onboarding@resend.dev>`,
          to: [params.to],
          reply_to: OWNER_ADMIN_EMAIL,
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      if (resendRes.ok) return { sent: true as const, provider: 'resend' as const };
      return { sent: false as const, provider: 'resend' as const, errorReason: `Resend status ${resendRes.status}` };
    } catch (err) {
      return {
        sent: false as const,
        provider: 'resend' as const,
        errorReason: err instanceof Error ? err.message : 'Resend request error',
      };
    }
  };

  const order =
    params.preferProvider === 'gmail_api'
      ? [tryGmailApi, tryBrevo, trySmtp, tryResend]
      : [tryBrevo, tryGmailApi, trySmtp, tryResend];

  let lastError: string | undefined;
  let lastProvider: 'brevo' | 'gmail_api' | 'gmail_smtp' | 'resend' | 'logged' = 'logged';
  for (const runner of order) {
    const result = await runner();
    if (!result) continue;
    if (result.sent) return result;
    lastError = result.errorReason;
    lastProvider = result.provider;
  }

  return {
    sent: false,
    provider: lastProvider,
    errorReason: lastError || 'no_newsletter_provider_configured',
  };
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  const tempPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tempPath, filePath);
}

function recordEmailHistory(entry: Omit<EmailHistoryItem, 'id' | 'createdAt'>): EmailHistoryItem {
  const existing = readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE);
  const full: EmailHistoryItem = {
    id: `eml_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  const next = [full, ...existing].slice(0, 500);
  writeJsonFile(EMAIL_HISTORY_FILE, next);
  return full;
}

function buildEmailSystemStatus(): EmailSystemStatus {
  const portfolio = readPortfolio();
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || OWNER_ADMIN_EMAIL).trim();
  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpConfigured = Boolean(smtpUser && rawPass && (!smtpUser.endsWith('@gmail.com') || /^[a-z]{16}$/i.test(rawPass)));
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const resendConfigured = Boolean(resendKey && resendKey.startsWith('re_'));
  let oauthClientConfigured = false;
  try {
    const fbPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(fbPath)) {
      const fb = JSON.parse(fs.readFileSync(fbPath, 'utf8')) as { oAuthClientId?: string; apiKey?: string };
      oauthClientConfigured = Boolean(fb.oAuthClientId && fb.apiKey);
    }
  } catch {
    oauthClientConfigured = false;
  }
  const maskedUser = smtpUser.includes('@')
    ? `${smtpUser.slice(0, 3)}***@${smtpUser.split('@')[1]}`
    : smtpUser;

  return {
    ownerEmail: OWNER_ADMIN_EMAIL,
    notificationEmail: portfolio.contact.notificationEmail || portfolio.contact.email || OWNER_ADMIN_EMAIL,
    emailNotificationsEnabled: portfolio.contact.emailNotificationsEnabled !== false,
    brevoConfigured: isBrevoConfigured(),
    brevoSenderEmail: getBrevoSenderEmail(OWNER_ADMIN_EMAIL),
    smtpConfigured,
    smtpUserMasked: maskedUser,
    resendConfigured,
    oauthClientConfigured,
    historyCount: readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE).length,
  };
}

function readVisitors(): VisitorStore {
  try {
    const raw = fs.readFileSync(VISITORS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VisitorStore>;
    return {
      totalVisitors: typeof parsed.totalVisitors === 'number' ? parsed.totalVisitors : 0,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return { totalVisitors: 0, sessions: [] };
  }
}

function writeVisitors(store: VisitorStore): void {
  const trimmedSessions = store.sessions.slice(-5000);
  writeJsonFile(VISITORS_FILE, {
    totalVisitors: store.totalVisitors,
    sessions: trimmedSessions,
  });
}

function ensureAndRolloverWeek(data: StoredAnalytics): {
  analytics: StoredAnalytics;
  changed: boolean;
} {
  const week = getCurrentIstWeekInfo();
  const history = Array.isArray(data.weeklyHistory) ? [...data.weeklyHistory] : [];
  let changed = false;

  if (!data.currentWeek || !data.currentWeek.weekKey) {
    const seedSessions = new Set<string>();
    let seedVisits = 0;
    for (const [dateStr, sessIds] of Object.entries(data.sessionsByDate)) {
      if (dateStr >= week.weekStart && dateStr <= week.weekEnd && Array.isArray(sessIds)) {
        for (const s of sessIds) seedSessions.add(s);
      }
    }
    for (const [dateStr, pv] of Object.entries(data.pageViewsByDate)) {
      if (dateStr >= week.weekStart && dateStr <= week.weekEnd && typeof pv === 'number') {
        seedVisits += pv;
      }
    }
    const sessions = Array.from(seedSessions);
    data.currentWeek = {
      weekKey: week.weekKey,
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      weekLabel: week.weekLabel,
      sessions,
      totalVisits: Math.max(seedVisits, sessions.length),
    };
    changed = true;
  } else if (data.currentWeek.weekKey !== week.weekKey) {
    const prev = data.currentWeek;
    history.unshift({
      weekKey: prev.weekKey,
      weekStart: prev.weekStart,
      weekEnd: prev.weekEnd,
      weekLabel: prev.weekLabel,
      visitors: Array.isArray(prev.sessions) ? prev.sessions.length : 0,
      totalVisits: typeof prev.totalVisits === 'number' ? prev.totalVisits : 0,
      endedAt: new Date().toISOString(),
    });
    data.currentWeek = {
      weekKey: week.weekKey,
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      weekLabel: week.weekLabel,
      sessions: [],
      totalVisits: 0,
    };
    changed = true;
  }

  data.weeklyHistory = history.slice(0, 52);
  return { analytics: data, changed };
}

function readAnalytics(): StoredAnalytics {
  const week = getCurrentIstWeekInfo();
  let parsedData: StoredAnalytics;
  try {
    const raw = fs.readFileSync(ANALYTICS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAnalytics>;
    parsedData = {
      totalVisitors: typeof parsed.totalVisitors === 'number' ? parsed.totalVisitors : 0,
      sessionsByDate:
        parsed.sessionsByDate && typeof parsed.sessionsByDate === 'object'
          ? parsed.sessionsByDate
          : {},
      pageViewsByDate:
        parsed.pageViewsByDate && typeof parsed.pageViewsByDate === 'object'
          ? parsed.pageViewsByDate
          : {},
      totalPageViews: typeof parsed.totalPageViews === 'number' ? parsed.totalPageViews : 0,
      sectionViews:
        parsed.sectionViews && typeof parsed.sectionViews === 'object' ? parsed.sectionViews : {},
      serviceInterest:
        parsed.serviceInterest && typeof parsed.serviceInterest === 'object'
          ? parsed.serviceInterest
          : {},
      cvActions: {
        preview: parsed.cvActions?.preview || 0,
        download: parsed.cvActions?.download || 0,
        open: parsed.cvActions?.open || 0,
      },
      currentWeek: parsed.currentWeek,
      weeklyHistory: Array.isArray(parsed.weeklyHistory) ? parsed.weeklyHistory : [],
      lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
    };
  } catch {
    parsedData = {
      totalVisitors: readVisitors().totalVisitors,
      sessionsByDate: {},
      pageViewsByDate: {},
      totalPageViews: 0,
      sectionViews: {},
      serviceInterest: {},
      cvActions: { preview: 0, download: 0, open: 0 },
      currentWeek: {
        weekKey: week.weekKey,
        weekStart: week.weekStart,
        weekEnd: week.weekEnd,
        weekLabel: week.weekLabel,
        sessions: [],
        totalVisits: 0,
      },
      weeklyHistory: [],
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  const { analytics, changed } = ensureAndRolloverWeek(parsedData);
  if (changed && fs.existsSync(ANALYTICS_FILE)) {
    writeAnalytics(analytics);
  }
  return analytics;
}

function writeAnalytics(data: StoredAnalytics): void {
  // Keep up to 90 days of daily buckets to bound file size cleanly
  const keys = Object.keys(data.sessionsByDate).sort();
  if (keys.length > 90) {
    for (const oldKey of keys.slice(0, keys.length - 90)) {
      delete data.sessionsByDate[oldKey];
      delete data.pageViewsByDate[oldKey];
    }
  }
  data.lastUpdatedAt = new Date().toISOString();
  writeJsonFile(ANALYTICS_FILE, data);
}

function buildAnalyticsSummary(): AnalyticsSummary {
  const store = readAnalytics();
  const visitorStore = readVisitors();
  const messages = readJsonArray<ContactMessage>(MESSAGES_FILE);
  const enquiries = readJsonArray<HireEnquiry>(ENQUIRIES_FILE);
  const meetings = readJsonArray<MeetingRequest>(MEETINGS_FILE);

  const today = todayKey();
  const monthPrefix = today.slice(0, 7);
  const dailyVisitors = (store.sessionsByDate[today] || []).length;

  const monthlySessionSet = new Set<string>();
  for (const [dateStr, sessIds] of Object.entries(store.sessionsByDate)) {
    if (dateStr.startsWith(monthPrefix) && Array.isArray(sessIds)) {
      for (const s of sessIds) monthlySessionSet.add(s);
    }
  }

  // Build genuine last-14-day trend (including zero days honestly)
  const dailyTrend: { date: string; visitors: number; pageViews: number }[] = [];
  for (let offset = 13; offset >= 0; offset--) {
    const d = new Date(Date.now() + IST_OFFSET_MS - offset * 86400_000).toISOString().slice(0, 10);
    dailyTrend.push({
      date: d,
      visitors: (store.sessionsByDate[d] || []).length,
      pageViews: store.pageViewsByDate[d] || 0,
    });
  }

  const weekInfo = getCurrentIstWeekInfo();
  const currentWeekBucket = {
    weekKey: store.currentWeek?.weekKey || weekInfo.weekKey,
    weekStart: store.currentWeek?.weekStart || weekInfo.weekStart,
    weekEnd: store.currentWeek?.weekEnd || weekInfo.weekEnd,
    weekLabel: store.currentWeek?.weekLabel || weekInfo.weekLabel,
    visitors: store.currentWeek?.sessions.length || 0,
    totalVisits: store.currentWeek?.totalVisits || 0,
  };

  return {
    totalVisitors: Math.max(store.totalVisitors, visitorStore.totalVisitors),
    dailyVisitors,
    monthlyVisitors: monthlySessionSet.size,
    weeklyVisitors: currentWeekBucket.visitors,
    weeklyVisits: currentWeekBucket.totalVisits,
    currentWeek: currentWeekBucket,
    weeklyHistory: store.weeklyHistory || [],
    totalPageViews: store.totalPageViews,
    sectionViews: store.sectionViews,
    serviceInterest: store.serviceInterest,
    cvActions: store.cvActions,
    hireEnquiriesCount: enquiries.length,
    contactSubmissionsCount: messages.length,
    meetingRequestsCount: meetings.length,
    dailyTrend,
    webVitals: store.webVitals,
    lastUpdatedAt: store.lastUpdatedAt,
  };
}

function ensureDirectoriesAndSeeds(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  if (!fs.existsSync(PORTFOLIO_FILE)) {
    writeJsonFile(PORTFOLIO_FILE, DEFAULT_PORTFOLIO);
  }
  if (!fs.existsSync(PORTFOLIO_VERSIONS_FILE)) writeJsonFile(PORTFOLIO_VERSIONS_FILE, []);
  if (!fs.existsSync(MESSAGES_FILE)) writeJsonFile(MESSAGES_FILE, []);
  if (!fs.existsSync(ENQUIRIES_FILE)) writeJsonFile(ENQUIRIES_FILE, []);
  if (!fs.existsSync(MEETINGS_FILE)) writeJsonFile(MEETINGS_FILE, []);
  if (!fs.existsSync(TESTIMONIALS_FILE)) writeJsonFile(TESTIMONIALS_FILE, []);
  if (!fs.existsSync(MODERATION_LOGS_FILE)) writeJsonFile(MODERATION_LOGS_FILE, []);
  if (!fs.existsSync(BLOCKED_OFFENDERS_FILE)) writeJsonFile(BLOCKED_OFFENDERS_FILE, []);
  if (!fs.existsSync(COMMENT_REPORTS_FILE)) writeJsonFile(COMMENT_REPORTS_FILE, []);
  if (!fs.existsSync(NEWSLETTER_FILE)) writeJsonFile(NEWSLETTER_FILE, []);
  if (!fs.existsSync(NEWSLETTER_CAMPAIGNS_FILE)) writeJsonFile(NEWSLETTER_CAMPAIGNS_FILE, []);
  if (!fs.existsSync(EMAIL_HISTORY_FILE)) writeJsonFile(EMAIL_HISTORY_FILE, []);
  if (!fs.existsSync(SPAM_STATS_FILE)) {
    writeJsonFile(SPAM_STATS_FILE, { totalBlocked: 0, byReason: {}, recentEvents: [] });
  }
  if (!fs.existsSync(VISITORS_FILE)) {
    writeJsonFile(VISITORS_FILE, { totalVisitors: 0, sessions: [] });
  }
  if (!fs.existsSync(ANALYTICS_FILE)) {
    writeJsonFile(ANALYTICS_FILE, {
      totalVisitors: readVisitors().totalVisitors,
      sessionsByDate: {},
      pageViewsByDate: {},
      totalPageViews: 0,
      sectionViews: {},
      serviceInterest: {},
      cvActions: { preview: 0, download: 0, open: 0 },
      lastUpdatedAt: new Date().toISOString(),
    });
  }

  const portfolio = readPortfolio();
  const defaultResumePath = path.resolve(UPLOADS_DIR, DEFAULT_RESUME_FILENAME);
  if (!fs.existsSync(defaultResumePath) || portfolio.contact.resumeOriginalName === DEFAULT_RESUME_FILENAME) {
    const pdfBuf = buildResumePdfBuffer(portfolio);
    fs.writeFileSync(defaultResumePath, pdfBuf);
  }

  const publicResumePath = path.resolve(PUBLIC_DIR, 'Ankur_Mishra_Resume.pdf');
  const activeUploadName = sanitizeFilename(
    portfolio.contact.resumeOriginalName || DEFAULT_RESUME_FILENAME
  );
  const activePath = path.resolve(UPLOADS_DIR, activeUploadName);
  if (fs.existsSync(activePath)) {
    fs.copyFileSync(activePath, publicResumePath);
  } else if (fs.existsSync(defaultResumePath)) {
    fs.copyFileSync(defaultResumePath, publicResumePath);
  }

  if (!fs.existsSync(AUTH_FILE)) {
    const configuredPassword = process.env.ADMIN_PASSWORD;
    if (configuredPassword && Buffer.byteLength(configuredPassword) < 16) {
      throw new Error('ADMIN_PASSWORD must contain at least 16 characters.');
    }
    const initialPassword = configuredPassword || crypto.randomBytes(32).toString('base64url');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(initialPassword, salt, 64).toString('hex');
    const record: AuthRecord = {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    writeJsonFile(AUTH_FILE, record);
  } else if (verifyPassword('Ankur2007@')) {
    updatePassword(crypto.randomBytes(32).toString('base64url'));
    console.warn(
      'Rotated the legacy default admin password. Configure ADMIN_PASSWORD or use the owner OTP to sign in.'
    );
  }
}

function readPortfolio(): PortfolioData {
  try {
    const raw = fs.readFileSync(PORTFOLIO_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    const normalized = normalizePortfolioData(parsed);
    return {
      ...normalized,
      lastSyncedAt,
      syncVersion: `${parsed.updatedAt || DEFAULT_PORTFOLIO.updatedAt}_${syncCount}`,
    };
  } catch {
    return {
      ...normalizePortfolioData(DEFAULT_PORTFOLIO),
      lastSyncedAt,
      syncVersion: `${DEFAULT_PORTFOLIO.updatedAt}_${syncCount}`,
    };
  }
}

function readDraftPortfolio(): { draft: PortfolioData; hasSavedDraft: boolean } {
  try {
    if (fs.existsSync(PORTFOLIO_DRAFT_FILE)) {
      const raw = fs.readFileSync(PORTFOLIO_DRAFT_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PortfolioData>;
      return {
        draft: normalizePortfolioData(parsed),
        hasSavedDraft: true,
      };
    }
  } catch {
    // Fall back to published state
  }
  return {
    draft: readPortfolio(),
    hasSavedDraft: false,
  };
}

function writeDraftPortfolio(data: PortfolioData): PortfolioData {
  const normalized = normalizePortfolioData(data);
  const payload: PortfolioData = {
    ...normalized,
    updatedAt: new Date().toISOString(),
  };
  writeJsonFile(PORTFOLIO_DRAFT_FILE, payload);
  return payload;
}

function readVersions(): PortfolioVersionEntry[] {
  return readJsonArray<PortfolioVersionEntry>(PORTFOLIO_VERSIONS_FILE);
}

function saveVersionSnapshot(
  snapshot: PortfolioData,
  label?: string,
  summary?: string,
  clearHistory = false
): PortfolioVersionEntry {
  const existingVersions = readVersions();
  const nextVersionNumber =
    clearHistory
      ? 1
      : existingVersions.reduce(
          (highest, version) =>
            version &&
            Number.isFinite(version.versionNumber)
              ? Math.max(highest, version.versionNumber)
              : highest,
          0
        ) + 1;
  const entry: PortfolioVersionEntry = {
    id: `ver_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    versionNumber: nextVersionNumber,
    label: (label || '').trim().slice(0, 80) || 'Latest Version',
    createdAt: new Date().toISOString(),
    summary:
      (summary || '').trim().slice(0, 200) ||
      `${(snapshot.customPages || []).length} custom pages, ${(snapshot.customSections || []).length} custom sections`,
    snapshot: normalizePortfolioData(snapshot),
  };
  writeJsonFile(
    PORTFOLIO_VERSIONS_FILE,
    clearHistory ? [entry] : [entry, ...existingVersions].slice(0, 50)
  );
  return entry;
}

function getPublicPortfolioView(): PortfolioData {
  const full = readPortfolio();
  const publicContact = { ...full.contact };
  delete publicContact.notificationEmail;
  delete publicContact.emailNotificationsEnabled;
  const approvedTestimonials = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE)
    .filter((t) => t.status === 'approved')
    .map((t) => ({
      id: t.id,
      authorName: t.authorName,
      authorRole: t.authorRole,
      organization: t.organization,
      quote: t.quote,
      status: 'approved' as const,
      createdAt: t.createdAt,
    }));
  const publicServices = full.servicesComingSoon
    ? []
    : full.services.filter((s) => s.published === true);
  const publicBlog = (full.blogPosts || []).filter((p) => p.published !== false);
  const publicPosts = (full.posts || []).filter((p) => p.published !== false);
  const publicCustomPages = (full.customPages || []).filter((p) => p.published !== false);
  const publicBuiltInSections = (full.builtInSections || []).filter(
    (s) => s.id !== 'competitions'
  );

  return {
    ...full,
    contact: publicContact,
    certifications: Array.isArray(full.certifications) ? full.certifications : [],
    competitions: [],
    builtInSections: publicBuiltInSections,
    services: publicServices,
    posts: publicPosts,
    blogPosts: publicBlog,
    customPages: publicCustomPages,
    testimonials: approvedTestimonials,
  };
}

function writePortfolio(
  data: PortfolioData,
  versionLabel?: string,
  options?: { preserveDraft?: boolean }
): void {
  const normalized = normalizePortfolioData(data);
  const now = new Date().toISOString();
  const sanitizedServices = (normalized.services || []).filter(
    (s) => !(s.title || '').toLowerCase().includes('digital marketing')
  );
  const payload: PortfolioData = {
    ...normalized,
    services: sanitizedServices,
    updatedAt: now,
    lastPublishedAt: now,
    lastSyncedAt: now,
  };
  // Always retain strictly the latest published version snapshot
  saveVersionSnapshot(payload, versionLabel);

  writeJsonFile(PORTFOLIO_FILE, payload);
  if (!options?.preserveDraft && fs.existsSync(PORTFOLIO_DRAFT_FILE)) {
    fs.unlinkSync(PORTFOLIO_DRAFT_FILE);
  }
  lastSyncedAt = now;
  syncCount += 1;

  // Keep generated default PDF synchronized if no custom file is set
  const defaultResumePath = path.resolve(UPLOADS_DIR, DEFAULT_RESUME_FILENAME);
  if (payload.contact.resumeOriginalName === DEFAULT_RESUME_FILENAME || !fs.existsSync(defaultResumePath)) {
    const pdfBuf = buildResumePdfBuffer(payload);
    fs.writeFileSync(defaultResumePath, pdfBuf);
    fs.copyFileSync(defaultResumePath, path.resolve(PUBLIC_DIR, 'Ankur_Mishra_Resume.pdf'));
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      fs.copyFileSync(defaultResumePath, path.resolve(distDir, 'Ankur_Mishra_Resume.pdf'));
    }
  }
}

function runScheduledBackgroundSync(): void {
  syncCount += 1;
  lastSyncedAt = new Date().toISOString();
  readAnalytics();
  const current = readPortfolio();
  if (current.contact.resumeOriginalName === DEFAULT_RESUME_FILENAME) {
    const defaultResumePath = path.resolve(UPLOADS_DIR, DEFAULT_RESUME_FILENAME);
    const pdfBuf = buildResumePdfBuffer(current);
    fs.writeFileSync(defaultResumePath, pdfBuf);
    fs.copyFileSync(defaultResumePath, path.resolve(PUBLIC_DIR, 'Ankur_Mishra_Resume.pdf'));
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      fs.copyFileSync(defaultResumePath, path.resolve(distDir, 'Ankur_Mishra_Resume.pdf'));
    }
  }
}

function verifyPassword(password: string): boolean {
  try {
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const record = JSON.parse(raw) as AuthRecord;
    const derived = crypto.scryptSync(password, record.salt, 64);
    const stored = Buffer.from(record.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function updatePassword(newPassword: string): void {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
  const record: AuthRecord = {
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  writeJsonFile(AUTH_FILE, record);
}

function createSessionToken(email: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12-hour automatic expiry
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', email: email.toLowerCase(), exp })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawValue = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawValue);
    } catch {
      out[key] = '';
    }
  }
  return out;
}

function isAuthenticatedRequest(req: express.Request): boolean {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
      email?: string;
    };
    return (
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now() &&
      typeof decoded.email === 'string' &&
      decoded.email.toLowerCase() === OWNER_ADMIN_EMAIL
    );
  } catch {
    return false;
  }
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!isAuthenticatedRequest(req)) {
    res.status(401).json({ error: 'Unauthorized. Owner authentication required.' });
    return;
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    const origin = req.headers.origin;
    if (origin) {
      let sameOrigin = false;
      try {
        const requestOrigin = new URL(`${req.protocol}://${req.get('host')}`).origin;
        sameOrigin = new URL(origin).origin === requestOrigin;
      } catch {
        sameOrigin = false;
      }
      if (!sameOrigin) {
        res.status(403).json({ error: 'CSRF check failed.' });
        return;
      }
    }
  }
  next();
}

function sanitizeFilename(input: string): string {
  const base = path.basename(input).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base || `file_${Date.now()}`;
}

async function startServer(): Promise<void> {
  ensureDirectoriesAndSeeds();

  // Schedule backend 5-minute (300,000ms) synchronization loop
  setInterval(runScheduledBackgroundSync, 300_000);

  const app = express();
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '15mb' }));
  app.use(express.text({ type: 'text/plain', limit: '32kb' }));
  const sentThankYouKeys = new Set<string>();

  // Dynamic XML Sitemap & Robots.txt for Search Engines
  app.get('/sitemap.xml', (req, res) => {
    const publicView = getPublicPortfolioView();
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'ankur-mishra-portfolio.ai.studio';
    const origin = (process.env.APP_URL || `${proto}://${host}`).replace(/\/+$/, '');
    const lastmod = (publicView.lastPublishedAt || publicView.updatedAt || new Date().toISOString()).slice(0, 10);

    const staticPaths = [
      '/',
      '/policies',
      '/privacy-policy',
      '/terms-and-conditions',
      '/cookie-policy',
      '/disclaimer',
      '/copyright-intellectual-property',
      '/ai-assistant-disclaimer',
      '/contact-communication-policy',
      '/data-retention-deletion-policy',
      '/accessibility-statement',
      '/external-links-disclaimer',
    ];
    const projectPaths = (publicView.projects || []).map(
      (p) => `/projects/${encodeURIComponent(p.id)}`
    );
    const customPaths = (publicView.customPages || [])
      .filter((pg) => pg.published)
      .map((pg) => `/${pg.slug}`);

    const allUrls = [...staticPaths, ...projectPaths, ...customPaths].map((routePath) => {
      const priority = routePath === '/' ? '1.0' : routePath.startsWith('/projects/') ? '0.8' : '0.6';
      return `  <url>\n    <loc>${escapeHtml(`${origin}${routePath}`)}</loc>\n    <lastmod>${escapeHtml(lastmod)}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
    });

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls.join('\n')}\n</urlset>\n`
    );
  });

  app.get('/robots.txt', (req, res) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'ankur-mishra-portfolio.ai.studio';
    const origin = (process.env.APP_URL || `${proto}://${host}`).replace(/\/+$/, '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
    );
  });

  // Public Portfolio API (filtered to approved/published records only + sync metadata)
  app.get('/api/portfolio', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.json(getPublicPortfolioView());
  });

  // Public Spam Protection (reCAPTCHA config & single-use signed anti-bot challenge)
  app.get('/api/spam-protection/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getSpamProtectionPublicConfig());
  });

  app.get('/api/spam-protection/challenge', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(createSpamChallenge(SPAM_CHALLENGE_SECRET));
  });

  // Resume Download / Embedded PDF Preview
  app.get('/api/resume/download', (req, res) => {
    const portfolio = readPortfolio();
    const candidateName = sanitizeFilename(
      portfolio.contact.resumeOriginalName || DEFAULT_RESUME_FILENAME
    );
    let targetPath = path.resolve(UPLOADS_DIR, candidateName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      targetPath = path.resolve(UPLOADS_DIR, DEFAULT_RESUME_FILENAME);
    }
    if (!fs.existsSync(targetPath)) {
      fs.writeFileSync(targetPath, buildResumePdfBuffer(portfolio));
    }

    const downloadName = sanitizeFilename(
      portfolio.contact.resumeDownloadName || 'Ankur_Mishra_Resume.pdf'
    );
    const isPreview = req.query.preview === '1';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${isPreview ? 'inline' : 'attachment'}; filename="${downloadName}"`
    );
    res.sendFile(targetPath);
  });

  // Downloadable Full Professional Profile PDF
  app.get('/api/profile/download', (_req, res) => {
    const portfolio = getPublicPortfolioView();
    const pdfBuf = buildResumePdfBuffer(portfolio);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Ankur_Mishra_Professional_Profile.pdf"'
    );
    res.send(pdfBuf);
  });

  // Serve uploaded files safely (certificates, photos, project visuals, custom resumes)
  app.get('/api/files/:filename', (req, res) => {
    const safeName = sanitizeFilename(req.params.filename);
    const filePath = path.resolve(UPLOADS_DIR, safeName);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(filePath);
  });

  // Public Contact Form Submission
  app.post('/api/contact', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Partial<ContactMessage> & SpamCheckPayload;
      const { name, email, subject, message } = body;
      if (
        !name?.trim() ||
        !email?.trim() ||
        !EMAIL_REGEX.test(email.trim()) ||
        !subject?.trim() ||
        !message?.trim()
      ) {
        res.status(400).json({
          error: 'Please fill in your name, a valid email address, subject, and message.',
        });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/contact',
        action: 'contact_submit',
        payload: body,
        textFields: [name, email, subject, message],
        requireInteractive: true,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const messages = readJsonArray<ContactMessage>(MESSAGES_FILE);
      const newEntry: ContactMessage = {
        id: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 160),
        subject: subject.trim().slice(0, 200),
        message: message.trim().slice(0, 4000),
        createdAt: new Date().toISOString(),
      };
      messages.unshift(newEntry);
      writeJsonFile(MESSAGES_FILE, messages);

      const portfolio = readPortfolio();
      const notifyEnabled = portfolio.contact.emailNotificationsEnabled !== false;
      const recipientEmail =
        portfolio.contact.notificationEmail || portfolio.contact.email || OWNER_ADMIN_EMAIL;

      let delivery: { sent: boolean; provider: string; errorReason?: string } = {
        sent: false,
        provider: 'disabled',
      };
      if (notifyEnabled) {
        delivery = await dispatchEmailNotification({
          to: recipientEmail,
          replyTo: newEntry.email,
          subject: `Portfolio Contact: ${newEntry.subject}`,
          text: `Name: ${newEntry.name}\nEmail: ${newEntry.email}\nSubject: ${newEntry.subject}\n\nMessage:\n${newEntry.message}`,
          html: `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #cbd5e1;border-radius:12px;">
            <h2 style="margin:0 0 12px;color:#0B1221;">New Portfolio Contact Message</h2>
            <p><strong>Name:</strong> ${escapeHtml(newEntry.name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(newEntry.email)}</p>
            <p><strong>Subject:</strong> ${escapeHtml(newEntry.subject)}</p>
            <p style="margin-top:12px;padding:12px;background:#f4f7fb;border-radius:8px;">${escapeHtml(newEntry.message).replace(/\n/g, '<br/>')}</p>
          </div>`,
          fields: {
            name: newEntry.name,
            email: newEntry.email,
            _replyto: newEntry.email,
            subject: newEntry.subject,
            message: newEntry.message,
          },
          referer: String(req.headers.origin || process.env.APP_URL || ''),
        });
      }

      recordEmailHistory({
        mode: 'notification',
        direction: 'inbound_alert',
        sourceType: 'contact',
        relatedId: newEntry.id,
        from: newEntry.email,
        to: recipientEmail,
        replyTo: newEntry.email,
        subject: `Portfolio Contact: ${newEntry.subject}`,
        body: `From: ${newEntry.name} (${newEntry.email})\nSubject: ${newEntry.subject}\n\n${newEntry.message}`,
        provider:
          delivery.provider === 'brevo' ||
          delivery.provider === 'gmail_smtp' ||
          delivery.provider === 'resend' ||
          delivery.provider === 'formsubmit'
            ? delivery.provider
            : 'logged',
        status: delivery.sent ? 'sent' : 'failed',
        errorReason: delivery.errorReason,
      });

      res.status(201).json({
        ok: true,
        id: newEntry.id,
        emailSent: delivery.sent,
        message: `Thank you for reaching out. Your message has been sent to ${recipientEmail}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Hire Me & Opportunities Structured Enquiry Form
  app.post('/api/enquiries', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Partial<HireEnquiry> & SpamCheckPayload;
      const fullName = String(body.fullName || '').trim().slice(0, 120);
      const company = String(body.company || '').trim().slice(0, 140);
      const email = String(body.email || '').trim().slice(0, 160);
      const phone = String(body.phone || '').trim().slice(0, 40);
      const enquiryType = String(body.enquiryType || '').trim().slice(0, 80);
      const serviceRequired = String(body.serviceRequired || '').trim().slice(0, 140);
      const projectDescription = String(body.projectDescription || '').trim().slice(0, 4000);
      const budget = String(body.budget || '').trim().slice(0, 80);
      const expectedDeadline = String(body.expectedDeadline || '').trim().slice(0, 80);

      if (!fullName || !EMAIL_REGEX.test(email) || !enquiryType || !projectDescription) {
        res.status(400).json({
          error:
            'Please fill in Full Name, a valid Email Address, Enquiry Type, and Project Description.',
        });
        return;
      }

      const portfolio = readPortfolio();
      if (
        portfolio.servicesComingSoon &&
        enquiryType.toLowerCase() === 'service booking'
      ) {
        res.status(403).json({
          error: 'Service bookings are currently Coming Soon until services are published.',
        });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/enquiries',
        action: 'enquiry_submit',
        payload: body,
        textFields: [fullName, company, email, enquiryType, serviceRequired, projectDescription],
        requireInteractive: true,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const enquiries = readJsonArray<HireEnquiry>(ENQUIRIES_FILE);
      const entry: HireEnquiry = {
        id: `enq_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        fullName,
        company,
        email,
        phone,
        enquiryType,
        serviceRequired: serviceRequired || 'General Opportunity',
        projectDescription,
        budget: budget || 'Not specified',
        expectedDeadline: expectedDeadline || 'Flexible',
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      enquiries.unshift(entry);
      writeJsonFile(ENQUIRIES_FILE, enquiries);

      if (serviceRequired && !portfolio.servicesComingSoon) {
        const analytics = readAnalytics();
        analytics.serviceInterest[serviceRequired] =
          (analytics.serviceInterest[serviceRequired] || 0) + 1;
        writeAnalytics(analytics);
      }

      const recipientEmail =
        portfolio.contact.notificationEmail || portfolio.contact.email || OWNER_ADMIN_EMAIL;
      let delivery: { sent: boolean; provider: string; errorReason?: string } = {
        sent: false,
        provider: 'disabled',
      };
      const enquirySubject = `New ${enquiryType} Enquiry from ${fullName}`;
      const enquiryText = [
        `Full Name: ${fullName}`,
        `Company / Organisation: ${company || 'Not specified'}`,
        `Email: ${email}`,
        `Phone: ${phone || 'Not provided'}`,
        `Enquiry Type: ${enquiryType}`,
        `Role / Area: ${entry.serviceRequired}`,
        `Compensation / Budget: ${entry.budget}`,
        `Expected Timeline: ${entry.expectedDeadline}`,
        `\nDetails:\n${projectDescription}`,
      ].join('\n');

      if (portfolio.contact.emailNotificationsEnabled !== false) {
        delivery = await dispatchEmailNotification({
          to: recipientEmail,
          replyTo: email,
          subject: enquirySubject,
          text: enquiryText,
          html: `<div style="font-family:sans-serif;max-width:580px;padding:24px;border:1px solid #cbd5e1;border-radius:12px;">
            <h2 style="margin:0 0 12px;color:#0B1221;">New ${escapeHtml(enquiryType)} Enquiry</h2>
            <table style="width:100%;border-collapse:collapse;font-size:14px;color:#334155;">
              <tr><td style="padding:6px 0;font-weight:600;width:165px;">Full Name:</td><td>${escapeHtml(fullName)}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Company / Org:</td><td>${escapeHtml(company || 'Not specified')}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Email:</td><td>${escapeHtml(email)}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Phone:</td><td>${escapeHtml(phone || 'Not provided')}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Enquiry Type:</td><td>${escapeHtml(enquiryType)}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Role / Area:</td><td>${escapeHtml(entry.serviceRequired)}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Compensation / Budget:</td><td>${escapeHtml(entry.budget)}</td></tr>
              <tr><td style="padding:6px 0;font-weight:600;">Expected Timeline:</td><td>${escapeHtml(entry.expectedDeadline)}</td></tr>
            </table>
            <div style="margin-top:16px;padding:12px;background:#f4f7fb;border-radius:8px;font-size:13px;color:#1e293b;">
              <strong>Details:</strong><br/>${escapeHtml(projectDescription).replace(/\n/g, '<br/>')}
            </div>
          </div>`,
          fields: {
            full_name: fullName,
            company: company || 'Not specified',
            email,
            phone: phone || 'Not provided',
            enquiry_type: enquiryType,
            service_required: entry.serviceRequired,
            budget: entry.budget,
            expected_deadline: entry.expectedDeadline,
            description: projectDescription,
            _replyto: email,
          },
          referer: String(req.headers.origin || process.env.APP_URL || ''),
        });
      }

      recordEmailHistory({
        mode: 'notification',
        direction: 'inbound_alert',
        sourceType: 'job_enquiry',
        relatedId: entry.id,
        from: email,
        to: recipientEmail,
        replyTo: email,
        subject: enquirySubject,
        body: enquiryText,
        provider:
          delivery.provider === 'brevo' ||
          delivery.provider === 'gmail_smtp' ||
          delivery.provider === 'resend' ||
          delivery.provider === 'formsubmit'
            ? delivery.provider
            : 'logged',
        status: delivery.sent ? 'sent' : 'failed',
        errorReason: delivery.errorReason,
      });

      res.status(201).json({
        ok: true,
        id: entry.id,
        emailSent: delivery.sent,
        message: `Your enquiry has been recorded and forwarded to ${recipientEmail}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Book a Meeting Request
  app.post('/api/meetings', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Partial<MeetingRequest> & SpamCheckPayload;
      const name = String(body.name || '').trim().slice(0, 120);
      const email = String(body.email || '').trim().slice(0, 160);
      const preferredDate = String(body.preferredDate || '').trim().slice(0, 60);
      const preferredTime = String(body.preferredTime || '').trim().slice(0, 60);
      const meetingPurpose = String(body.meetingPurpose || '').trim().slice(0, 2000);

      if (!name || !EMAIL_REGEX.test(email) || !preferredDate || !preferredTime || !meetingPurpose) {
        res.status(400).json({
          error: 'Please enter Name, a valid Email, Preferred Date, Preferred Time, and Purpose.',
        });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/meetings',
        action: 'meeting_submit',
        payload: body,
        textFields: [name, email, preferredDate, preferredTime, meetingPurpose],
        requireInteractive: true,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const meetings = readJsonArray<MeetingRequest>(MEETINGS_FILE);
      const entry: MeetingRequest = {
        id: `meet_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        name,
        email,
        preferredDate,
        preferredTime,
        meetingPurpose,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      meetings.unshift(entry);
      writeJsonFile(MEETINGS_FILE, meetings);

      const portfolio = readPortfolio();
      const recipientEmail =
        portfolio.contact.notificationEmail || portfolio.contact.email || OWNER_ADMIN_EMAIL;
      let delivery: { sent: boolean; provider: string; errorReason?: string } = {
        sent: false,
        provider: 'disabled',
      };
      const meetingSubject = `Meeting Request: ${name} (${preferredDate} at ${preferredTime})`;
      const meetingText = `Name: ${name}\nEmail: ${email}\nPreferred Date: ${preferredDate}\nPreferred Time: ${preferredTime}\n\nMeeting Purpose:\n${meetingPurpose}`;
      if (portfolio.contact.emailNotificationsEnabled !== false) {
        delivery = await dispatchEmailNotification({
          to: recipientEmail,
          replyTo: email,
          subject: meetingSubject,
          text: meetingText,
          html: `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #cbd5e1;border-radius:12px;">
            <h2 style="margin:0 0 12px;color:#0B1221;">New Meeting Request</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Preferred Date:</strong> ${escapeHtml(preferredDate)}</p>
            <p><strong>Preferred Time:</strong> ${escapeHtml(preferredTime)}</p>
            <p style="margin-top:12px;padding:12px;background:#f4f7fb;border-radius:8px;"><strong>Purpose:</strong><br/>${escapeHtml(meetingPurpose).replace(/\n/g, '<br/>')}</p>
          </div>`,
          fields: {
            name,
            email,
            preferred_date: preferredDate,
            preferred_time: preferredTime,
            meeting_purpose: meetingPurpose,
            _replyto: email,
          },
          referer: String(req.headers.origin || process.env.APP_URL || ''),
        });
      }

      recordEmailHistory({
        mode: 'notification',
        direction: 'inbound_alert',
        sourceType: 'meeting',
        relatedId: entry.id,
        from: email,
        to: recipientEmail,
        replyTo: email,
        subject: meetingSubject,
        body: meetingText,
        provider:
          delivery.provider === 'brevo' ||
          delivery.provider === 'gmail_smtp' ||
          delivery.provider === 'resend' ||
          delivery.provider === 'formsubmit'
            ? delivery.provider
            : 'logged',
        status: delivery.sent ? 'sent' : 'failed',
        errorReason: delivery.errorReason,
      });

      const ownerFirstName = (portfolio.profile.fullName || 'Ankur').split(' ')[0];
      res.status(201).json({
        ok: true,
        id: entry.id,
        emailSent: delivery.sent,
        message: `Meeting request submitted! ${ownerFirstName} will confirm your slot via ${email}.`,
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Genuine Testimonial / Comment Submission (AI Moderation + Anti-Abuse + Owner Approval)
  app.post('/api/testimonials', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Partial<TestimonialItem> & SpamCheckPayload;
      const authorName = String(body.authorName || '').trim().slice(0, 100);
      const authorRole = String(body.authorRole || '').trim().slice(0, 120);
      const organization = String(body.organization || '').trim().slice(0, 120);
      const quote = String(body.quote || '').trim().slice(0, 1500);

      if (!authorName || !authorRole || !quote) {
        res.status(400).json({ error: 'Please enter your name, role, and genuine feedback.' });
        return;
      }

      const actor = computeActorIdentity(req, SPAM_CHALLENGE_SECRET);
      const activeBlock = isClientBlocked(BLOCKED_OFFENDERS_FILE, actor.clientHash);
      if (activeBlock) {
        res.status(403).json({
          error:
            'Your access to submit comments is currently restricted due to repeated policy violations.',
          blocked: true,
        });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/testimonials',
        action: 'testimonial_submit',
        payload: body,
        textFields: [authorName, authorRole, organization, quote],
        requireInteractive: true,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
      const geminiClient = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;
      const mod = await moderatePortfolioComment({
        authorName,
        authorRole,
        organization,
        quote,
        geminiClient,
      });

      const testimonials = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
      if (!mod.allowed) {
        const flaggedItem: TestimonialItem = {
          id: `test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          authorName,
          authorRole,
          organization,
          quote,
          status: 'flagged',
          moderation: {
            severity: mod.severity,
            categories: mod.categories,
            reason: mod.reason,
            autoFlagged: true,
            clientHash: actor.clientHash,
          },
          createdAt: new Date().toISOString(),
        };
        testimonials.unshift(flaggedItem);
        writeJsonFile(TESTIMONIALS_FILE, testimonials);

        recordModerationLog(MODERATION_LOGS_FILE, {
          testimonialId: flaggedItem.id,
          clientHash: actor.clientHash,
          maskedActor: actor.maskedActor,
          authorName,
          excerpt: quote.slice(0, 140),
          decision: 'flagged_blocked',
          severity: mod.severity,
          categories: mod.categories,
          reason: mod.reason,
          source: mod.source,
        });

        registerOffenseAndMaybeBlock({
          blockedFile: BLOCKED_OFFENDERS_FILE,
          logsFile: MODERATION_LOGS_FILE,
          clientHash: actor.clientHash,
          maskedActor: actor.maskedActor,
          authorName,
          reason: mod.reason,
        });

        const appealToken = signAppealToken(
          flaggedItem.id,
          actor.clientHash,
          SPAM_CHALLENGE_SECRET
        );
        res.status(422).json({
          ok: false,
          moderated: true,
          error: mod.politeMessage,
          appealId: flaggedItem.id,
          appealToken,
          categories: mod.categories,
        });
        return;
      }

      const item: TestimonialItem = {
        id: `test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        authorName,
        authorRole,
        organization,
        quote,
        status: 'pending',
        moderation: {
          severity: 'none',
          categories: [],
          reason: mod.reason,
          autoFlagged: false,
          clientHash: actor.clientHash,
        },
        createdAt: new Date().toISOString(),
      };
      testimonials.unshift(item);
      writeJsonFile(TESTIMONIALS_FILE, testimonials);

      recordModerationLog(MODERATION_LOGS_FILE, {
        testimonialId: item.id,
        clientHash: actor.clientHash,
        maskedActor: actor.maskedActor,
        authorName,
        excerpt: quote.slice(0, 140),
        decision: 'allowed_pending',
        severity: 'none',
        categories: [],
        reason: mod.reason,
        source: mod.source,
      });

      res.status(201).json({
        ok: true,
        message: 'Thank you! Your feedback passed safety screening and awaits owner review.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Moderation Appeal Submission
  app.post('/api/testimonials/appeal', async (req, res, next) => {
    try {
      const body = (req.body || {}) as {
        appealToken?: string;
        appealReason?: string;
      };
      const verified = verifyAppealToken(String(body.appealToken || ''), SPAM_CHALLENGE_SECRET);
      if (!verified) {
        res.status(400).json({
          error: 'Your appeal window expired or could not be verified. Please resubmit your feedback respectfully.',
        });
        return;
      }

      const appealReason = String(body.appealReason || '').trim().slice(0, 500);
      if (appealReason.length < 8) {
        res.status(400).json({ error: 'Please explain briefly why your comment should be reconsidered.' });
        return;
      }

      const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
      const geminiClient = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;
      const appealCheck = await moderatePortfolioComment({
        authorName: 'Appeal',
        authorRole: 'Visitor',
        organization: '',
        quote: appealReason,
        geminiClient,
      });
      if (!appealCheck.allowed) {
        res.status(422).json({
          error: 'Please keep your moderation appeal respectful and free of abusive phrasing.',
        });
        return;
      }

      const testimonials = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
      const target = testimonials.find((t) => t.id === verified.testimonialId);
      if (!target) {
        res.status(404).json({ error: 'Original comment record could not be located.' });
        return;
      }

      const actor = computeActorIdentity(req, SPAM_CHALLENGE_SECRET);
      const updated = testimonials.map((t) =>
        t.id === verified.testimonialId
          ? {
              ...t,
              status: 'appealed' as const,
              moderation: {
                severity: t.moderation?.severity || ('medium' as const),
                categories: t.moderation?.categories || [],
                reason: t.moderation?.reason || 'Flagged for review',
                autoFlagged: true,
                clientHash: t.moderation?.clientHash || verified.clientHash,
                appealText: appealReason,
                appealedAt: new Date().toISOString(),
              },
            }
          : t
      );
      writeJsonFile(TESTIMONIALS_FILE, updated);

      recordModerationLog(MODERATION_LOGS_FILE, {
        testimonialId: target.id,
        clientHash: verified.clientHash,
        maskedActor: actor.maskedActor,
        authorName: target.authorName,
        excerpt: appealReason.slice(0, 140),
        decision: 'appealed',
        severity: target.moderation?.severity || 'low',
        categories: target.moderation?.categories || [],
        reason: `Visitor submitted appeal: ${appealReason.slice(0, 100)}`,
        source: 'visitor_appeal',
      });

      res.json({
        ok: true,
        message: 'Your appeal has been sent to Ankur Mishra for manual review. Thank you for your patience.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Report Comment Option (rate-limited, duplicate-safe)
  app.post('/api/testimonials/:id/report', async (req, res, next) => {
    try {
      const testimonialId = String(req.params.id || '').trim().slice(0, 80);
      const body = (req.body || {}) as {
        reason?: string;
        details?: string;
      } & SpamCheckPayload;

      const reason = String(body.reason || '').trim().slice(0, 120);
      const details = String(body.details || '').trim().slice(0, 500);

      if (!testimonialId) {
        res.status(400).json({ error: 'Comment identifier is required.' });
        return;
      }
      if (!reason) {
        res.status(400).json({ error: 'Please select a reason for reporting this comment.' });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/testimonials/report',
        action: 'testimonial_report',
        payload: body,
        textFields: [reason, details],
        requireInteractive: false,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const testimonials = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
      const target = testimonials.find((t) => t.id === testimonialId && t.status === 'approved');
      if (!target) {
        res.status(404).json({ error: 'Reported comment could not be found.' });
        return;
      }

      const actor = computeActorIdentity(req, SPAM_CHALLENGE_SECRET);
      const existingReports = readJsonArray<CommentReportItem>(COMMENT_REPORTS_FILE);
      const alreadyReported = existingReports.some(
        (r) =>
          r.testimonialId === testimonialId &&
          r.reporterHash === actor.clientHash &&
          r.status === 'open'
      );
      if (alreadyReported) {
        res.status(409).json({
          error: 'You have already reported this comment. It is currently queued for owner review.',
        });
        return;
      }

      const report: CommentReportItem = {
        id: `rep_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        testimonialId: target.id,
        commentAuthor: target.authorName,
        commentExcerpt: target.quote.slice(0, 180),
        reason,
        details,
        reporterHash: actor.clientHash,
        status: 'open',
        createdAt: new Date().toISOString(),
      };

      writeJsonFile(COMMENT_REPORTS_FILE, [report, ...existingReports].slice(0, 500));
      recordModerationLog(MODERATION_LOGS_FILE, {
        testimonialId: target.id,
        clientHash: actor.clientHash,
        maskedActor: actor.maskedActor,
        authorName: target.authorName,
        excerpt: target.quote.slice(0, 140),
        decision: 'flagged_blocked',
        severity: 'low',
        categories: ['user_report'],
        reason: `Comment reported by visitor: ${reason}`,
        source: 'visitor_appeal',
      });

      res.status(201).json({
        ok: true,
        message: 'Thank you. This comment has been flagged for owner review.',
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Newsletter Subscription (consent-enforced, duplicate-safe, automatic welcome email)
  app.post('/api/newsletter', async (req, res, next) => {
    try {
      const body = (req.body || {}) as {
        email?: string;
        name?: string;
        consent?: boolean;
        source?: NewsletterSubscriberSource;
      } & SpamCheckPayload;
      const email = String(body.email || '')
        .trim()
        .toLowerCase()
        .slice(0, 160);
      const name = String(body.name || '').trim().slice(0, 100);
      const consent = body.consent === true;
      const allowedSources: NewsletterSubscriberSource[] = ['homepage', 'modal', 'contact_card', 'admin'];
      const source: NewsletterSubscriberSource =
        body.source && allowedSources.includes(body.source) ? body.source : 'homepage';

      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      if (!consent) {
        res.status(400).json({
          error: 'Please tick the consent checkbox to confirm you want to receive newsletter updates.',
        });
        return;
      }

      const spamCheck = await enforceSpamProtection({
        req,
        statsFile: SPAM_STATS_FILE,
        secret: SPAM_CHALLENGE_SECRET,
        endpoint: '/api/newsletter',
        action: 'newsletter_submit',
        payload: body,
        textFields: [email, name],
        requireInteractive: false,
      });
      if (!spamCheck.ok) {
        if (spamCheck.retryAfterSeconds) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSeconds));
        }
        res.status(spamCheck.status).json({ error: spamCheck.error, spamBlocked: true });
        return;
      }

      const list = readNewsletterSubscribers();
      const existingIndex = list.findIndex((item) => item.email === email);
      if (existingIndex >= 0 && list[existingIndex].status === 'subscribed') {
        res.status(409).json({
          ok: false,
          alreadySubscribed: true,
          error: 'This email address is already subscribed to newsletter updates.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const portfolio = readPortfolio();
      const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
      const siteUrl = getRequestAppOrigin(req);
      const unsubscribeToken = createUnsubscribeToken(email, SESSION_SECRET);
      const unsubscribeUrl = `${siteUrl}/?unsubscribe=${encodeURIComponent(unsubscribeToken)}#newsletter`;

      const subscriberRecord: NewsletterSubscriber =
        existingIndex >= 0
          ? {
              ...list[existingIndex],
              name: name || list[existingIndex].name,
              status: 'subscribed',
              consent: true,
              consentAt: nowIso,
              unsubscribedAt: undefined,
              source,
            }
          : {
              id: `sub_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
              email,
              name: name || undefined,
              status: 'subscribed',
              consent: true,
              consentAt: nowIso,
              source,
              createdAt: nowIso,
            };

      const welcomeEmail = buildWelcomeEmailContent({
        ownerName,
        ownerEmail: OWNER_ADMIN_EMAIL,
        subscriberName: subscriberRecord.name,
        subscriberEmail: email,
        unsubscribeUrl,
        siteUrl,
      });

      const welcomeDelivery = await dispatchDirectSubscriberEmail({
        to: email,
        toName: subscriberRecord.name,
        subject: welcomeEmail.subject,
        text: welcomeEmail.text,
        html: welcomeEmail.html,
      });

      subscriberRecord.welcomeSent = welcomeDelivery.sent;
      subscriberRecord.welcomeSentAt = welcomeDelivery.sent ? new Date().toISOString() : undefined;
      subscriberRecord.welcomeProvider = welcomeDelivery.provider;

      if (existingIndex >= 0) {
        list[existingIndex] = subscriberRecord;
      } else {
        list.unshift(subscriberRecord);
      }
      writeJsonFile(NEWSLETTER_FILE, list);

      recordEmailHistory({
        mode: 'notification',
        direction: 'outbound',
        sourceType: 'newsletter_welcome',
        relatedId: subscriberRecord.id,
        from: OWNER_ADMIN_EMAIL,
        to: email,
        replyTo: OWNER_ADMIN_EMAIL,
        subject: welcomeEmail.subject,
        body: welcomeEmail.text,
        provider: welcomeDelivery.provider,
        status: welcomeDelivery.sent ? 'sent' : 'failed',
        errorReason: welcomeDelivery.errorReason,
      });

      res.status(201).json({
        ok: true,
        welcomeEmailSent: welcomeDelivery.sent,
        message: welcomeDelivery.sent
          ? `Subscribed! A welcome email has been sent to ${email}.`
          : `Subscribed with consent! You will receive ${ownerName}’s updates and insights.`,
      });
    } catch (err) {
      next(err);
    }
  });

  // Public Newsletter Unsubscribe (supports one-click HMAC token or email opt-out)
  app.get('/api/newsletter/unsubscribe', (req, res) => {
    const token = String(req.query.token || '').trim();
    const verifiedEmail = verifyUnsubscribeToken(token, SESSION_SECRET);
    if (!verifiedEmail) {
      res.status(400).json({ error: 'Invalid or expired unsubscribe link.' });
      return;
    }

    const list = readNewsletterSubscribers();
    const idx = list.findIndex((item) => item.email === verifiedEmail);
    if (idx >= 0 && list[idx].status !== 'unsubscribed') {
      list[idx] = {
        ...list[idx],
        status: 'unsubscribed',
        unsubscribedAt: new Date().toISOString(),
      };
      writeJsonFile(NEWSLETTER_FILE, list);
    }

    const [local, domain] = verifiedEmail.split('@');
    const masked =
      local && domain ? `${local.slice(0, 2)}***@${domain}` : verifiedEmail;
    res.json({
      ok: true,
      unsubscribed: true,
      email: masked,
      message: `You (${masked}) have been unsubscribed cleanly and will no longer receive newsletter updates.`,
    });
  });

  app.post('/api/newsletter/unsubscribe', (req, res) => {
    const body = (req.body || {}) as { token?: string; email?: string };
    let targetEmail: string | null = null;
    if (body.token && typeof body.token === 'string') {
      targetEmail = verifyUnsubscribeToken(body.token, SESSION_SECRET);
      if (!targetEmail) {
        res.status(400).json({ error: 'Invalid or expired unsubscribe token.' });
        return;
      }
    } else if (body.email && typeof body.email === 'string') {
      const clean = body.email.trim().toLowerCase().slice(0, 160);
      if (!EMAIL_REGEX.test(clean)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      targetEmail = clean;
    } else {
      res.status(400).json({ error: 'Provide an email address or valid unsubscribe link.' });
      return;
    }

    const list = readNewsletterSubscribers();
    const idx = list.findIndex((item) => item.email === targetEmail);
    if (idx >= 0 && list[idx].status !== 'unsubscribed') {
      list[idx] = {
        ...list[idx],
        status: 'unsubscribed',
        unsubscribedAt: new Date().toISOString(),
      };
      writeJsonFile(NEWSLETTER_FILE, list);
    }

    res.json({
      ok: true,
      unsubscribed: true,
      message: 'If that address was subscribed, it has been unsubscribed and will no longer receive emails.',
    });
  });

  // Public Genuine Visitor Counter (All-time + Weekly Till Week End)
  app.get('/api/visitors', (_req, res) => {
    const store = readVisitors();
    const analytics = readAnalytics();
    const weekInfo = getCurrentIstWeekInfo();
    res.json({
      totalVisitors: Math.max(store.totalVisitors, analytics.totalVisitors),
      weeklyVisitors: analytics.currentWeek?.sessions.length || 0,
      weeklyVisits: analytics.currentWeek?.totalVisits || 0,
      weekLabel: analytics.currentWeek?.weekLabel || weekInfo.weekLabel,
      weekEnd: analytics.currentWeek?.weekEnd || weekInfo.weekEnd,
    });
  });

  app.post('/api/visitors/hit', (req, res) => {
    const body = (req.body || {}) as { sessionId?: string; analyticsConsent?: string };
    if (body.analyticsConsent !== 'granted') {
      const store = readVisitors();
      const analytics = readAnalytics();
      const weekInfo = getCurrentIstWeekInfo();
      res.json({
        totalVisitors: Math.max(store.totalVisitors, analytics.totalVisitors),
        weeklyVisitors: analytics.currentWeek?.sessions.length || 0,
        weeklyVisits: analytics.currentWeek?.totalVisits || 0,
        weekLabel: analytics.currentWeek?.weekLabel || weekInfo.weekLabel,
      });
      return;
    }
    const { sessionId } = body;
    const cleanId = (sessionId || '').trim().slice(0, 80);
    const store = readVisitors();
    const analytics = readAnalytics();
    const weekInfo = getCurrentIstWeekInfo();
    const today = weekInfo.todayIst;
    let counted = false;

    if (cleanId && !store.sessions.includes(cleanId)) {
      store.sessions.push(cleanId);
      store.totalVisitors += 1;
      writeVisitors(store);
      counted = true;
    } else if (!cleanId) {
      store.totalVisitors += 1;
      writeVisitors(store);
      counted = true;
    }

    analytics.totalVisitors = store.totalVisitors;
    analytics.totalPageViews += 1;
    analytics.pageViewsByDate[today] = (analytics.pageViewsByDate[today] || 0) + 1;
    if (cleanId) {
      const dayArr = analytics.sessionsByDate[today] || [];
      if (!dayArr.includes(cleanId)) {
        dayArr.push(cleanId);
        analytics.sessionsByDate[today] = dayArr;
      }
    }

    if (analytics.currentWeek) {
      analytics.currentWeek.totalVisits += 1;
      if (cleanId && !analytics.currentWeek.sessions.includes(cleanId)) {
        analytics.currentWeek.sessions.push(cleanId);
      } else if (!cleanId) {
        analytics.currentWeek.sessions.push(`anon_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`);
      }
    }

    writeAnalytics(analytics);

    res.json({
      totalVisitors: store.totalVisitors,
      weeklyVisitors: analytics.currentWeek?.sessions.length || 0,
      weeklyVisits: analytics.currentWeek?.totalVisits || 0,
      weekLabel: analytics.currentWeek?.weekLabel || weekInfo.weekLabel,
      weekEnd: analytics.currentWeek?.weekEnd || weekInfo.weekEnd,
      counted,
    });
  });

  // Public Leave Thank-You Email Endpoint (sends "Thank you for visiting" when visitor leaves)
  app.post('/api/visitors/thank-you', async (req, res, next) => {
    try {
      let parsed: { email?: string; name?: string; sessionId?: string } = {};
      if (typeof req.body === 'string') {
        try {
          parsed = JSON.parse(req.body) as { email?: string; name?: string; sessionId?: string };
        } catch {
          parsed = {};
        }
      } else if (req.body && typeof req.body === 'object') {
        parsed = req.body as { email?: string; name?: string; sessionId?: string };
      }

      const visitorEmail = String(parsed.email || '').trim().toLowerCase().slice(0, 160);
      const visitorName = String(parsed.name || '').trim().slice(0, 100);
      const sessionId = String(parsed.sessionId || '').trim().slice(0, 80);

      if (!EMAIL_REGEX.test(visitorEmail) || visitorEmail === OWNER_ADMIN_EMAIL) {
        res.json({ ok: false, skipped: true });
        return;
      }

      const dedupeKey = `${sessionId || todayKey()}::${visitorEmail}`;
      if (sentThankYouKeys.has(dedupeKey)) {
        res.json({ ok: true, alreadySent: true });
        return;
      }
      sentThankYouKeys.add(dedupeKey);
      if (sentThankYouKeys.size > 5000) sentThankYouKeys.clear();

      const portfolio = readPortfolio();
      const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
      const headline = portfolio.profile.headline || 'BBA (Entrepreneurship)';
      const institution = portfolio.profile.institution || 'IIM Udaipur';
      const availabilityLine =
        portfolio.profile.careerObjectives || 'Soon available for internship.';
      const greetingName = visitorName ? `Dear ${visitorName},` : 'Hello,';
      const delivery = await dispatchEmailNotification({
        to: visitorEmail,
        replyTo: portfolio.contact.email || OWNER_ADMIN_EMAIL,
        subject: `Thank you for visiting ${ownerName}’s Portfolio`,
        text: `${greetingName}\n\nThank you for visiting ${ownerName}’s portfolio website!\n\n${availabilityLine}\n\nIf you would like to continue the conversation or schedule a discussion, you can reply directly to this email (${portfolio.contact.email}) or connect via LinkedIn (${portfolio.contact.linkedinUrl}).\n\nWarm regards,\n${ownerName}\n${headline} | ${institution}`,
        html: `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #cbd5e1;border-radius:12px;">
          <h2 style="margin:0 0 12px;color:#0B1221;">Thank you for visiting ${escapeHtml(ownerName)}’s Portfolio</h2>
          <p style="color:#334155;font-size:14px;line-height:1.6;">${escapeHtml(greetingName)}</p>
          <p style="color:#334155;font-size:14px;line-height:1.6;">Thank you for taking the time to visit my personal portfolio website.</p>
          <p style="color:#1D4ED8;font-weight:600;font-size:14px;line-height:1.6;">${escapeHtml(availabilityLine)}</p>
          <p style="color:#334155;font-size:14px;line-height:1.6;">Feel free to reply directly to <a href="mailto:${escapeHtml(portfolio.contact.email)}">${escapeHtml(portfolio.contact.email)}</a> anytime.</p>
          <p style="margin-top:16px;color:#0B1221;font-size:13px;">Warm regards,<br/><strong>${escapeHtml(ownerName)}</strong><br/>${escapeHtml(headline)} · ${escapeHtml(institution)}</p>
        </div>`,
        fields: {
          name: visitorName || 'Visitor',
          email: visitorEmail,
          message: `Thank you for visiting ${ownerName}’s Portfolio.`,
        },
        referer: String(req.headers.origin || process.env.APP_URL || ''),
      });

      res.json({ ok: true, emailSent: delivery.sent });
    } catch (err) {
      next(err);
    }
  });

  // Public Genuine Analytics Event Logger
  app.post('/api/analytics/event', (req, res) => {
    const body = (req.body || {}) as {
      type?: 'section_view' | 'service_interest' | 'cv_preview' | 'cv_download' | 'cv_open';
      section?: string;
      label?: string;
      analyticsConsent?: string;
    };
    if (body.analyticsConsent !== 'granted') {
      res.status(204).end();
      return;
    }
    const { type, section, label } = body;
    const analytics = readAnalytics();

    if (type === 'section_view' && typeof section === 'string' && section.trim()) {
      const key = section.trim().slice(0, 50);
      analytics.sectionViews[key] = (analytics.sectionViews[key] || 0) + 1;
    } else if (type === 'service_interest' && typeof label === 'string' && label.trim()) {
      const key = label.trim().slice(0, 80);
      analytics.serviceInterest[key] = (analytics.serviceInterest[key] || 0) + 1;
    } else if (type === 'cv_preview') {
      analytics.cvActions.preview += 1;
    } else if (type === 'cv_download') {
      analytics.cvActions.download += 1;
    } else if (type === 'cv_open') {
      analytics.cvActions.open += 1;
    }

    writeAnalytics(analytics);
    res.json({ ok: true });
  });

  // Public Web Vitals Performance Telemetry (aggregated averages only, zero PII)
  app.post('/api/analytics/vitals', (req, res) => {
    const body = (req.body || {}) as {
      lcpMs?: number;
      fcpMs?: number;
      cls?: number;
      ttfbMs?: number;
      analyticsConsent?: string;
    };
    if (body.analyticsConsent !== 'granted') {
      res.status(204).end();
      return;
    }
    const analytics = readAnalytics();
    const prev = analytics.webVitals || { samples: 0 };
    const n = prev.samples;
    const avg = (oldVal: number | undefined, nextVal: unknown, max: number) => {
      if (typeof nextVal !== 'number' || !Number.isFinite(nextVal) || nextVal < 0 || nextVal > max) {
        return oldVal;
      }
      if (typeof oldVal !== 'number') return Number(nextVal.toFixed(3));
      return Number((((oldVal * n) + nextVal) / (n + 1)).toFixed(3));
    };
    analytics.webVitals = {
      samples: n + 1,
      lcpMs: avg(prev.lcpMs, body.lcpMs, 60000),
      fcpMs: avg(prev.fcpMs, body.fcpMs, 60000),
      cls: avg(prev.cls, body.cls, 10),
      ttfbMs: avg(prev.ttfbMs, body.ttfbMs, 30000),
    };
    writeAnalytics(analytics);
    res.json({ ok: true });
  });

  // Admin Session & Owner-Email Auth Routes
  app.get('/api/admin/session', (req, res) => {
    const authenticated = isAuthenticatedRequest(req);
    res.json({
      authenticated,
      email: authenticated ? OWNER_ADMIN_EMAIL : undefined,
    });
  });

  app.post('/api/admin/request-otp', async (req, res, next) => {
    try {
      const retryAfterSeconds = getAuthRateLimit(req, 'otp', 3, 15 * 60 * 1000);
      if (retryAfterSeconds) {
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({ error: 'Too many OTP requests. Please try again later.' });
        return;
      }
      const { email } = (req.body || {}) as { email?: string };
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || normalized !== OWNER_ADMIN_EMAIL) {
        res.status(403).json({
          error: 'Access denied. Only the authorized owner Gmail address can request an OTP.',
        });
        return;
      }

      const code = String(crypto.randomInt(100000, 1000000));
      activeOtps.set(OWNER_ADMIN_EMAIL, {
        hash: hashOtp(code),
        expiresAt: Date.now() + 10 * 60 * 1000,
        attempts: 0,
      });

      const delivery = await dispatchEmailNotification({
        to: OWNER_ADMIN_EMAIL,
        subject: `${code} is your Admin Dashboard verification code`,
        text: `Your 6-digit Admin Dashboard OTP is: ${code}\n\nEnter this code to log into Ankur Mishra's Portfolio Admin Dashboard. It expires in 10 minutes.`,
        html: `<div style="font-family:sans-serif;max-width:480px;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#0f172a;">Admin Dashboard Login Code</h2>
          <p style="color:#475569;font-size:14px;line-height:1.5;">Use the 6-digit verification code below to sign in to your portfolio admin dashboard:</p>
          <div style="margin:20px 0;padding:16px;background:#f1f5f9;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:8px;color:#1D4ED8;">${code}</div>
          <p style="color:#64748b;font-size:12px;">This code expires in 10 minutes. If you did not request this login, you can ignore this email.</p>
        </div>`,
        fields: {
          verification_code: code,
          expires_in: '10 minutes',
          notice: 'Use this 6-digit OTP to log in to your Portfolio Admin Dashboard.',
        },
        referer: String(req.headers.origin || process.env.APP_URL || ''),
      });

      if (!delivery.sent) {
        activeOtps.delete(OWNER_ADMIN_EMAIL);
      }

      const failureMessage =
        delivery.errorReason === 'gmail_app_password_required' ||
        delivery.errorReason === 'gmail_auth_rejected'
          ? 'Gmail rejected GMAIL_APP_PASSWORD (Google requires a 16-character App Password from myaccount.google.com/apppasswords). Please sign in using "Email + Passcode".'
          : 'Gmail delivery is not configured yet in this environment. Please sign in using "Email + Passcode".';

      res.json({
        ok: true,
        sent: delivery.sent,
        provider: delivery.provider,
        message: delivery.sent
          ? 'A 6-digit OTP has been sent to your Gmail inbox. Enter it below to log in.'
          : failureMessage,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/login', (req, res) => {
    const retryAfterSeconds = getAuthRateLimit(req, 'login', 10, 15 * 60 * 1000);
    if (retryAfterSeconds) {
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }
    const { email, password, otp } = (req.body || {}) as {
      email?: string;
      password?: string;
      otp?: string;
    };
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!normalizedEmail || normalizedEmail !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        error: 'Access denied. Only the authorized owner email can log into the Admin Dashboard.',
      });
      return;
    }

    let verified = false;
    if (otp && otp.trim()) {
      const record = activeOtps.get(OWNER_ADMIN_EMAIL);
      if (!record || record.expiresAt < Date.now()) {
        activeOtps.delete(OWNER_ADMIN_EMAIL);
        res.status(401).json({
          error: 'Verification code is missing or expired. Please request a new code.',
        });
        return;
      }
      record.attempts += 1;
      if (record.attempts > 5) {
        activeOtps.delete(OWNER_ADMIN_EMAIL);
        res.status(429).json({
          error: 'Too many incorrect code attempts. Please request a new verification code.',
        });
        return;
      }
      const submittedHash = Buffer.from(hashOtp(otp.trim()), 'hex');
      const storedHash = Buffer.from(record.hash, 'hex');
      if (
        submittedHash.length !== storedHash.length ||
        !crypto.timingSafeEqual(submittedHash, storedHash)
      ) {
        res.status(401).json({ error: 'Invalid verification code.' });
        return;
      }
      activeOtps.delete(OWNER_ADMIN_EMAIL);
      verified = true;
    } else if (password && verifyPassword(password)) {
      verified = true;
    }

    if (!verified) {
      res.status(401).json({
        error: 'Invalid credentials for the authorized owner email.',
      });
      return;
    }

    const token = createSessionToken(OWNER_ADMIN_EMAIL);
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      partitioned: isHttps,
      path: '/',
      maxAge: 1000 * 60 * 60 * 12,
    });
    res.json({ authenticated: true, email: OWNER_ADMIN_EMAIL });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const retryAfterSeconds = getAuthRateLimit(req, 'password-change', 5, 15 * 60 * 1000);
    if (retryAfterSeconds) {
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({ error: 'Too many password changes attempted. Please try again later.' });
      return;
    }
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !verifyPassword(currentPassword)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (!newPassword || Buffer.byteLength(newPassword.trim()) < 16) {
      res.status(400).json({ error: 'New password must be at least 16 characters long.' });
      return;
    }
    updatePassword(newPassword.trim());
    res.json({ ok: true, message: 'Admin password updated successfully.' });
  });

  // Protected Admin Bootstrap (returns draft + published + versions + all private submissions & genuine analytics)
  app.get('/api/admin/bootstrap', requireAdmin, (_req, res) => {
    const { draft, hasSavedDraft } = readDraftPortfolio();
    res.json({
      portfolio: draft,
      publishedPortfolio: readPortfolio(),
      hasSavedDraft,
      versions: readVersions(),
      messages: readJsonArray<ContactMessage>(MESSAGES_FILE),
      enquiries: readJsonArray<HireEnquiry>(ENQUIRIES_FILE),
      meetings: readJsonArray<MeetingRequest>(MEETINGS_FILE),
      testimonials: readJsonArray<TestimonialItem>(TESTIMONIALS_FILE),
      moderationLogs: readJsonArray<ModerationLogEntry>(MODERATION_LOGS_FILE),
      blockedOffenders: readJsonArray<BlockedOffender>(BLOCKED_OFFENDERS_FILE),
      commentReports: readJsonArray<CommentReportItem>(COMMENT_REPORTS_FILE),
      newsletter: readNewsletterSubscribers(),
      newsletterCampaigns: readJsonArray<NewsletterCampaignItem>(NEWSLETTER_CAMPAIGNS_FILE),
      emailHistory: readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE),
      emailStatus: buildEmailSystemStatus(),
      spamStats: buildSpamProtectionStats(SPAM_STATS_FILE),
      analytics: buildAnalyticsSummary(),
      syncStatus: {
        intervalSeconds: 300,
        lastSyncedAt,
        syncCount,
      },
    });
  });

  // Admin Draft Save (persists changes without affecting live public website)
  app.put('/api/admin/draft', requireAdmin, (req, res) => {
    const incoming = req.body as PortfolioData;
    if (
      !incoming ||
      typeof incoming !== 'object' ||
      !incoming.profile ||
      typeof incoming.profile !== 'object' ||
      !incoming.contact ||
      typeof incoming.contact !== 'object'
    ) {
      res.status(400).json({ error: 'Invalid draft portfolio payload.' });
      return;
    }
    const savedDraft = writeDraftPortfolio(incoming);
    res.json({ ok: true, draft: savedDraft, hasSavedDraft: true });
  });

  app.post('/api/admin/draft/discard', requireAdmin, (_req, res) => {
    if (fs.existsSync(PORTFOLIO_DRAFT_FILE)) {
      fs.unlinkSync(PORTFOLIO_DRAFT_FILE);
    }
    res.json({ ok: true, portfolio: readPortfolio(), hasSavedDraft: false });
  });

  // Admin Manual Sync Trigger
  app.post('/api/admin/sync-now', requireAdmin, (_req, res) => {
    runScheduledBackgroundSync();
    res.json({
      ok: true,
      lastSyncedAt,
      syncCount,
      portfolio: getPublicPortfolioView(),
    });
  });

  // Admin Portfolio Publish Route (publishes live + saves version restore point)
  app.put('/api/admin/portfolio', requireAdmin, (req, res) => {
    const body = req.body as PortfolioData & { _versionLabel?: string };
    if (
      !body ||
      typeof body !== 'object' ||
      !body.profile ||
      typeof body.profile !== 'object' ||
      !body.contact ||
      typeof body.contact !== 'object'
    ) {
      res.status(400).json({ error: 'Invalid portfolio payload.' });
      return;
    }
    const { _versionLabel, ...incoming } = body;
    writePortfolio(incoming as PortfolioData, typeof _versionLabel === 'string' ? _versionLabel : undefined);
    res.json({
      ok: true,
      portfolio: readPortfolio(),
      publicPortfolio: getPublicPortfolioView(),
      versions: readVersions(),
      hasSavedDraft: false,
    });
  });

  // Admin Version History & Restore
  app.get('/api/admin/versions', requireAdmin, (_req, res) => {
    res.json({ versions: readVersions() });
  });

  app.post('/api/admin/versions/:id/restore', requireAdmin, (req, res) => {
    const mode = (req.body as { mode?: 'draft' | 'publish' })?.mode || 'publish';
    const target = readVersions().find((v) => v.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Saved version not found.' });
      return;
    }
    if (mode === 'draft') {
      const savedDraft = writeDraftPortfolio(target.snapshot);
      res.json({
        ok: true,
        mode: 'draft',
        portfolio: savedDraft,
        hasSavedDraft: true,
        versions: readVersions(),
      });
      return;
    }
    writePortfolio(target.snapshot, `Restored from v${target.versionNumber}`);
    res.json({
      ok: true,
      mode: 'publish',
      portfolio: readPortfolio(),
      publicPortfolio: getPublicPortfolioView(),
      versions: readVersions(),
      hasSavedDraft: false,
    });
  });

  app.post('/api/admin/versions/clear-history', requireAdmin, (_req, res) => {
    const latest = readPortfolio();
    const entry = saveVersionSnapshot(
      latest,
      'Latest Version',
      'Current live portfolio (all prior history cleared)',
      true
    );
    if (fs.existsSync(PORTFOLIO_DRAFT_FILE)) {
      fs.unlinkSync(PORTFOLIO_DRAFT_FILE);
    }
    writeJsonFile(MODERATION_LOGS_FILE, []);
    writeJsonFile(BLOCKED_OFFENDERS_FILE, []);
    writeJsonFile(COMMENT_REPORTS_FILE, []);
    writeJsonFile(EMAIL_HISTORY_FILE, []);
    writeJsonFile(NEWSLETTER_CAMPAIGNS_FILE, []);
    const emptySpamStats = { totalBlocked: 0, byReason: {}, recentEvents: [] };
    writeJsonFile(SPAM_STATS_FILE, emptySpamStats);
    const store = readAnalytics();
    store.weeklyHistory = [];
    store.lastUpdatedAt = new Date().toISOString();
    writeAnalytics(store);

    res.json({
      ok: true,
      versions: [entry],
      moderationLogs: [],
      blockedOffenders: [],
      commentReports: [],
      emailHistory: [],
      newsletterCampaigns: [],
      spamStats: emptySpamStats,
      analytics: buildAnalyticsSummary(),
      hasSavedDraft: false,
    });
  });

  // Admin File Upload Route (Photo, Resume PDF, Certificate PDF/Image, Project Image, Custom Block Media)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const { filename, mimeType, dataBase64, kind } = (req.body || {}) as {
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
      kind?: 'avatar' | 'resume' | 'certificate' | 'project' | 'media';
    };

    if (
      typeof filename !== 'string' ||
      !filename.trim() ||
      typeof dataBase64 !== 'string' ||
      !dataBase64.trim() ||
      typeof kind !== 'string' ||
      !['avatar', 'resume', 'certificate', 'project', 'media'].includes(kind)
    ) {
      res.status(400).json({ error: 'Missing or invalid file upload payload.' });
      return;
    }

    const allowedImage = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedPdf = ['application/pdf'];
    const isPdf = allowedPdf.includes(mimeType || '') || filename.toLowerCase().endsWith('.pdf');
    const isImg = allowedImage.includes(mimeType || '');

    if (kind === 'resume' && !isPdf) {
      res.status(400).json({ error: 'Resume must be a valid PDF file.' });
      return;
    }
    if ((kind === 'avatar' || kind === 'project' || kind === 'media') && !isImg) {
      res.status(400).json({ error: 'Image must be a JPG, PNG, or WEBP file.' });
      return;
    }
    if (kind === 'certificate' && !isPdf && !isImg) {
      res.status(400).json({ error: 'Certificate must be a PDF, JPG, PNG, or WEBP file.' });
      return;
    }

    const rawBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0) {
      res.status(400).json({ error: 'Uploaded file is empty.' });
      return;
    }
    if (buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'File exceeds 10 MB maximum upload size.' });
      return;
    }

    const ext = path.extname(filename) || (isPdf ? '.pdf' : '.png');
    const cleanBase = sanitizeFilename(path.basename(filename, ext));
    const storedName = `${kind}_${cleanBase}_${Date.now()}${ext.toLowerCase()}`;
    const targetPath = path.resolve(UPLOADS_DIR, storedName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);

    if (kind === 'resume') {
      const publicResumePath = path.resolve(PUBLIC_DIR, 'Ankur_Mishra_Resume.pdf');
      fs.writeFileSync(publicResumePath, buffer);
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        fs.writeFileSync(path.resolve(distDir, 'Ankur_Mishra_Resume.pdf'), buffer);
      }
      const current = readPortfolio();
      current.contact.resumeFileUrl = '/api/resume/download';
      current.contact.resumeOriginalName = storedName;
      current.contact.resumeUpdatedAt = new Date().toISOString().slice(0, 10);
      writePortfolio(current, 'Updated Resume PDF', { preserveDraft: true });
      if (fs.existsSync(PORTFOLIO_DRAFT_FILE)) {
        const { draft } = readDraftPortfolio();
        draft.contact.resumeFileUrl = '/api/resume/download';
        draft.contact.resumeOriginalName = storedName;
        draft.contact.resumeUpdatedAt = current.contact.resumeUpdatedAt;
        writeDraftPortfolio(draft);
      }
      res.json({
        ok: true,
        fileUrl: '/api/resume/download',
        storedName,
        originalName: filename,
        mimeType: 'application/pdf',
      });
      return;
    }

    res.json({
      ok: true,
      fileUrl: `/api/files/${storedName}`,
      storedName,
      originalName: filename,
      mimeType: mimeType || (isPdf ? 'application/pdf' : 'image/png'),
    });
  });

  // Admin Contact Inbox
  app.get('/api/admin/messages', requireAdmin, (_req, res) => {
    res.json(readJsonArray<ContactMessage>(MESSAGES_FILE));
  });

  app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const messages = readJsonArray<ContactMessage>(MESSAGES_FILE).filter(
      (m) => m.id !== req.params.id
    );
    writeJsonFile(MESSAGES_FILE, messages);
    res.json({ ok: true });
  });

  // Admin Hire Me Enquiries + CSV Export
  app.get('/api/admin/enquiries', requireAdmin, (_req, res) => {
    res.json(readJsonArray<HireEnquiry>(ENQUIRIES_FILE));
  });

  app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const status = (req.body as { status?: HireEnquiry['status'] })?.status;
    if (!status || !['new', 'reviewed', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const enquiries = readJsonArray<HireEnquiry>(ENQUIRIES_FILE).map((e) =>
      e.id === req.params.id ? { ...e, status } : e
    );
    writeJsonFile(ENQUIRIES_FILE, enquiries);
    res.json({ ok: true });
  });

  app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const enquiries = readJsonArray<HireEnquiry>(ENQUIRIES_FILE).filter(
      (e) => e.id !== req.params.id
    );
    writeJsonFile(ENQUIRIES_FILE, enquiries);
    res.json({ ok: true });
  });

  app.get('/api/admin/enquiries/export', requireAdmin, (_req, res) => {
    const enquiries = readJsonArray<HireEnquiry>(ENQUIRIES_FILE);
    const headers = [
      'ID',
      'Full Name',
      'Company / Organisation',
      'Email',
      'Phone',
      'Enquiry Type',
      'Service Required',
      'Budget',
      'Expected Deadline',
      'Status',
      'Project Description',
      'Submitted At',
    ];
    const rows = enquiries.map((e) =>
      [
        e.id,
        e.fullName,
        e.company,
        e.email,
        e.phone,
        e.enquiryType,
        e.serviceRequired,
        e.budget,
        e.expectedDeadline,
        e.status,
        e.projectDescription,
        e.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Ankur_Mishra_Enquiries_${todayKey()}.csv"`
    );
    res.send(csv);
  });

  // Admin Meeting Requests
  app.patch('/api/admin/meetings/:id', requireAdmin, (req, res) => {
    const status = (req.body as { status?: MeetingRequest['status'] })?.status;
    if (!status || !['pending', 'confirmed', 'completed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const meetings = readJsonArray<MeetingRequest>(MEETINGS_FILE).map((m) =>
      m.id === req.params.id ? { ...m, status } : m
    );
    writeJsonFile(MEETINGS_FILE, meetings);
    res.json({ ok: true });
  });

  app.delete('/api/admin/meetings/:id', requireAdmin, (req, res) => {
    const meetings = readJsonArray<MeetingRequest>(MEETINGS_FILE).filter(
      (m) => m.id !== req.params.id
    );
    writeJsonFile(MEETINGS_FILE, meetings);
    res.json({ ok: true });
  });

  // Admin Comment / Testimonial Moderation, User Reports & Offender Blocking
  app.get('/api/admin/moderation', requireAdmin, (_req, res) => {
    res.json({
      testimonials: readJsonArray<TestimonialItem>(TESTIMONIALS_FILE),
      moderationLogs: readJsonArray<ModerationLogEntry>(MODERATION_LOGS_FILE),
      blockedOffenders: readJsonArray<BlockedOffender>(BLOCKED_OFFENDERS_FILE),
      commentReports: readJsonArray<CommentReportItem>(COMMENT_REPORTS_FILE),
    });
  });

  app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      status?: CommentReportItem['status'];
      action?: 'none' | 'reject_comment' | 'delete_comment';
    };
    const status = body.status;
    if (!status || !['open', 'reviewed', 'dismissed'].includes(status)) {
      res.status(400).json({ error: 'Invalid report status.' });
      return;
    }

    const reports = readJsonArray<CommentReportItem>(COMMENT_REPORTS_FILE);
    const targetReport = reports.find((r) => r.id === req.params.id);
    if (!targetReport) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    const updatedReports = reports.map((r) =>
      r.id === req.params.id
        ? { ...r, status, reviewedAt: new Date().toISOString() }
        : r
    );
    writeJsonFile(COMMENT_REPORTS_FILE, updatedReports);

    if (body.action === 'reject_comment' || body.action === 'delete_comment') {
      const existing = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
      const targetComment = existing.find((t) => t.id === targetReport.testimonialId);
      if (targetComment) {
        const nextComments =
          body.action === 'delete_comment'
            ? existing.filter((t) => t.id !== targetComment.id)
            : existing.map((t) =>
                t.id === targetComment.id
                  ? {
                      ...t,
                      status: 'rejected' as const,
                      moderation: {
                        severity: t.moderation?.severity || 'low',
                        categories: t.moderation?.categories || ['user_report'],
                        reason: targetReport.reason,
                        autoFlagged: t.moderation?.autoFlagged,
                        clientHash: t.moderation?.clientHash,
                        appealText: t.moderation?.appealText,
                        appealedAt: t.moderation?.appealedAt,
                        reviewedAt: new Date().toISOString(),
                      },
                    }
                  : t
              );
        writeJsonFile(TESTIMONIALS_FILE, nextComments);
        const ch = targetComment.moderation?.clientHash || 'admin_unknown';
        recordModerationLog(MODERATION_LOGS_FILE, {
          testimonialId: targetComment.id,
          clientHash: ch,
          maskedActor: ch === 'admin_unknown' ? 'Visitor' : `Visitor-${ch.slice(0, 6).toUpperCase()}`,
          authorName: targetComment.authorName,
          excerpt: targetComment.quote.slice(0, 140),
          decision: body.action === 'delete_comment' ? 'deleted' : 'rejected',
          severity: 'medium',
          categories: ['user_report'],
          reason: `Admin resolved user report (${targetReport.reason}) with ${body.action}.`,
          source: 'admin',
        });
      }
    }

    res.json({ ok: true, report: updatedReports.find((r) => r.id === req.params.id) });
  });

  app.delete('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const reports = readJsonArray<CommentReportItem>(COMMENT_REPORTS_FILE).filter(
      (r) => r.id !== req.params.id
    );
    writeJsonFile(COMMENT_REPORTS_FILE, reports);
    res.json({ ok: true });
  });

  app.patch('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const status = (req.body as { status?: TestimonialItem['status'] })?.status;
    if (!status || !['pending', 'approved', 'rejected', 'flagged'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const existing = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
    const target = existing.find((t) => t.id === req.params.id);
    const list = existing.map((t) =>
      t.id === req.params.id
        ? {
            ...t,
            status,
            moderation: {
              severity: t.moderation?.severity || 'none',
              categories: t.moderation?.categories || [],
              reason: t.moderation?.reason || '',
              autoFlagged: t.moderation?.autoFlagged,
              clientHash: t.moderation?.clientHash,
              appealText: t.moderation?.appealText,
              appealedAt: t.moderation?.appealedAt,
              reviewedAt: new Date().toISOString(),
            },
          }
        : t
    );
    writeJsonFile(TESTIMONIALS_FILE, list);
    if (target) {
      const ch = target.moderation?.clientHash || 'admin_unknown';
      recordModerationLog(MODERATION_LOGS_FILE, {
        testimonialId: target.id,
        clientHash: ch,
        maskedActor: ch === 'admin_unknown' ? 'Visitor' : `Visitor-${ch.slice(0, 6).toUpperCase()}`,
        authorName: target.authorName,
        excerpt: target.quote.slice(0, 140),
        decision: status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'flagged_blocked',
        severity: target.moderation?.severity || 'none',
        categories: target.moderation?.categories || [],
        reason: `Admin marked comment as ${status}.`,
        source: 'admin',
      });
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const existing = readJsonArray<TestimonialItem>(TESTIMONIALS_FILE);
    const target = existing.find((t) => t.id === req.params.id);
    const list = existing.filter((t) => t.id !== req.params.id);
    writeJsonFile(TESTIMONIALS_FILE, list);
    if (target) {
      const ch = target.moderation?.clientHash || 'admin_unknown';
      recordModerationLog(MODERATION_LOGS_FILE, {
        testimonialId: target.id,
        clientHash: ch,
        maskedActor: ch === 'admin_unknown' ? 'Visitor' : `Visitor-${ch.slice(0, 6).toUpperCase()}`,
        authorName: target.authorName,
        excerpt: target.quote.slice(0, 140),
        decision: 'deleted',
        severity: target.moderation?.severity || 'none',
        categories: target.moderation?.categories || [],
        reason: 'Deleted permanently by owner.',
        source: 'admin',
      });
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/moderation/block', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      clientHash?: string;
      reason?: string;
      permanent?: boolean;
    };
    const clientHash = String(body.clientHash || '').trim();
    if (!clientHash || clientHash === 'admin_unknown') {
      res.status(400).json({ error: 'No actor identifier associated with this submission.' });
      return;
    }
    const reason = String(body.reason || '').trim().slice(0, 200) || 'Blocked by portfolio owner';
    const permanent = body.permanent !== false;
    const list = readJsonArray<BlockedOffender>(BLOCKED_OFFENDERS_FILE);
    const existingIdx = list.findIndex((b) => b.clientHash === clientHash);
    const maskedActor = `Visitor-${clientHash.slice(0, 6).toUpperCase()}`;
    const blocker: BlockedOffender = {
      id: existingIdx >= 0 ? list[existingIdx].id : `blk_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      clientHash,
      maskedActor,
      reason,
      strikes: (existingIdx >= 0 ? list[existingIdx].strikes : 0) + 1,
      blockedBy: 'admin',
      permanent,
      blockedAt: new Date().toISOString(),
      ...(permanent ? {} : { expiresAt: new Date(Date.now() + 30 * 86400_000).toISOString() }),
    };
    if (existingIdx >= 0) list[existingIdx] = blocker;
    else list.unshift(blocker);
    writeJsonFile(BLOCKED_OFFENDERS_FILE, list);

    recordModerationLog(MODERATION_LOGS_FILE, {
      clientHash,
      maskedActor,
      authorName: 'Admin Action',
      excerpt: reason,
      decision: 'admin_blocked',
      severity: 'high',
      categories: ['admin_block'],
      reason,
      source: 'admin',
    });
    res.json({ ok: true, blockedOffender: blocker });
  });

  app.delete('/api/admin/moderation/block/:id', requireAdmin, (req, res) => {
    const next = readJsonArray<BlockedOffender>(BLOCKED_OFFENDERS_FILE).filter(
      (b) => b.id !== req.params.id
    );
    writeJsonFile(BLOCKED_OFFENDERS_FILE, next);
    res.json({ ok: true });
  });

  // Admin Newsletter Subscriber Management & Bulk Campaign Delivery (Owner-only)
  app.get('/api/admin/newsletter', requireAdmin, (_req, res) => {
    res.json({
      subscribers: readNewsletterSubscribers(),
      campaigns: readJsonArray<NewsletterCampaignItem>(NEWSLETTER_CAMPAIGNS_FILE),
      emailStatus: buildEmailSystemStatus(),
    });
  });

  app.patch('/api/admin/newsletter/:id', requireAdmin, (req, res) => {
    const requestedStatus = (req.body as { status?: 'subscribed' | 'unsubscribed' })?.status;
    if (!requestedStatus || !['subscribed', 'unsubscribed'].includes(requestedStatus)) {
      res.status(400).json({ error: 'Invalid subscriber status.' });
      return;
    }
    const list = readNewsletterSubscribers();
    const idx = list.findIndex((s) => s.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    if (requestedStatus === 'subscribed' && list[idx].consent !== true) {
      res.status(400).json({
        error: 'Cannot resubscribe a contact without recorded subscriber consent.',
      });
      return;
    }
    list[idx] = {
      ...list[idx],
      status: requestedStatus,
      ...(requestedStatus === 'unsubscribed'
        ? { unsubscribedAt: new Date().toISOString() }
        : { unsubscribedAt: undefined }),
    };
    writeJsonFile(NEWSLETTER_FILE, list);
    res.json({ ok: true, subscriber: list[idx] });
  });

  app.delete('/api/admin/newsletter/:id', requireAdmin, (req, res) => {
    const list = readNewsletterSubscribers().filter((s) => s.id !== req.params.id);
    writeJsonFile(NEWSLETTER_FILE, list);
    res.json({ ok: true });
  });

  app.post('/api/admin/newsletter/send', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {
      subject?: string;
      body?: string;
      category?: NewsletterCategory;
      recipientMode?: 'all' | 'selected';
      selectedIds?: string[];
      confirmed?: boolean;
    };

    const subject = String(body.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 220);
    const messageBody = String(body.body || '').trim().slice(0, 20000);
    const allowedCategories: NewsletterCategory[] = [
      'custom',
      'project',
      'certificate',
      'achievement',
      'portfolio_update',
    ];
    const category: NewsletterCategory =
      body.category && allowedCategories.includes(body.category) ? body.category : 'custom';
    const recipientMode: 'all' | 'selected' = body.recipientMode === 'selected' ? 'selected' : 'all';
    const selectedIdSet = new Set(Array.isArray(body.selectedIds) ? body.selectedIds : []);

    if (!subject) {
      res.status(400).json({ error: 'Please enter a newsletter subject line.' });
      return;
    }
    if (!messageBody) {
      res.status(400).json({ error: 'Please enter the newsletter message content.' });
      return;
    }
    if (body.confirmed !== true) {
      res.status(400).json({ error: 'Bulk email confirmation is required before sending.' });
      return;
    }

    const allSubscribers = readNewsletterSubscribers();
    const eligible = allSubscribers.filter(
      (s) => s.status === 'subscribed' && s.consent === true
    );
    const targets =
      recipientMode === 'selected' ? eligible.filter((s) => selectedIdSet.has(s.id)) : eligible;

    if (targets.length === 0) {
      res.status(400).json({
        error: 'No active, consented subscribers match your selection.',
      });
      return;
    }

    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    let verifiedGmailToken: string | undefined;
    if (gmailToken) {
      const check = await verifyGmailAccessToken(gmailToken);
      if (!check.ok) {
        res.status(check.status).json({ errorCode: 'GMAIL_AUTH_REQUIRED', error: check.error });
        return;
      }
      if (check.email && check.email !== OWNER_ADMIN_EMAIL) {
        res.status(403).json({
          errorCode: 'GMAIL_ACCOUNT_MISMATCH',
          error: `Connected Google account (${check.email}) does not match authorized owner Gmail (${OWNER_ADMIN_EMAIL}).`,
        });
        return;
      }
      verifiedGmailToken = gmailToken;
    }

    const sysStatus = buildEmailSystemStatus();
    if (
      !sysStatus.brevoConfigured &&
      !verifiedGmailToken &&
      !sysStatus.smtpConfigured &&
      !sysStatus.resendConfigured
    ) {
      res.status(400).json({
        error: `No email delivery provider is active. Configure BREVO_API_KEY (recommended), connect ${OWNER_ADMIN_EMAIL} via Google sign-in, or add GMAIL_APP_PASSWORD in Secrets.`,
      });
      return;
    }

    const portfolio = readPortfolio();
    const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
    const siteUrl = getRequestAppOrigin(req);

    let sentCount = 0;
    let failedCount = 0;
    let usedProvider: NewsletterCampaignItem['provider'] = sysStatus.brevoConfigured
      ? 'brevo'
      : verifiedGmailToken
        ? 'gmail_api'
        : sysStatus.smtpConfigured
          ? 'gmail_smtp'
          : 'resend';
    let lastErrorReason: string | undefined;

    for (const subscriber of targets) {
      const token = createUnsubscribeToken(subscriber.email, SESSION_SECRET);
      const unsubscribeUrl = `${siteUrl}/?unsubscribe=${encodeURIComponent(token)}#newsletter`;
      const emailContent = buildCampaignEmailContent({
        ownerName,
        ownerEmail: OWNER_ADMIN_EMAIL,
        category,
        subject,
        body: messageBody,
        unsubscribeUrl,
        siteUrl,
      });

      const result = await dispatchDirectSubscriberEmail({
        to: subscriber.email,
        toName: subscriber.name,
        subject: emailContent.subject,
        text: emailContent.text,
        html: emailContent.html,
        gmailAccessToken: verifiedGmailToken,
        preferProvider: sysStatus.brevoConfigured ? 'brevo' : verifiedGmailToken ? 'gmail_api' : 'gmail_smtp',
      });

      usedProvider = result.provider;
      if (result.sent) {
        sentCount += 1;
      } else {
        failedCount += 1;
        if (result.errorReason) lastErrorReason = result.errorReason;
      }
    }

    const campaignStatus: NewsletterCampaignItem['status'] =
      sentCount === targets.length ? 'sent' : sentCount > 0 ? 'partial' : 'failed';

    const campaign: NewsletterCampaignItem = {
      id: `cmp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      subject,
      body: messageBody,
      category,
      recipientMode,
      targetCount: targets.length,
      sentCount,
      failedCount,
      recipients: targets.map((s) => s.email),
      senderEmail: OWNER_ADMIN_EMAIL,
      provider: usedProvider,
      status: campaignStatus,
      errorReason: lastErrorReason,
      createdAt: new Date().toISOString(),
    };

    const campaigns = readJsonArray<NewsletterCampaignItem>(NEWSLETTER_CAMPAIGNS_FILE);
    campaigns.unshift(campaign);
    writeJsonFile(NEWSLETTER_CAMPAIGNS_FILE, campaigns.slice(0, 200));

    const recipientPreview =
      targets.length <= 3
        ? targets.map((s) => s.email).join(', ')
        : `${targets
            .slice(0, 3)
            .map((s) => s.email)
            .join(', ')} (+${targets.length - 3} more)`;

    const historyEntry = recordEmailHistory({
      mode: 'compose',
      direction: 'outbound',
      sourceType: 'newsletter_campaign',
      relatedId: campaign.id,
      from: OWNER_ADMIN_EMAIL,
      to: recipientPreview,
      replyTo: OWNER_ADMIN_EMAIL,
      subject: `[Newsletter] ${subject}`,
      body: messageBody,
      provider: usedProvider,
      status: sentCount > 0 ? 'sent' : 'failed',
      errorReason: lastErrorReason,
    });

    if (sentCount === 0) {
      res.status(502).json({
        ok: false,
        campaign,
        historyEntry,
        error: lastErrorReason || 'Failed to deliver newsletter emails.',
      });
      return;
    }

    res.status(201).json({
      ok: true,
      campaign,
      historyEntry,
      message:
        failedCount === 0
          ? `Newsletter sent to ${sentCount} consented subscriber${sentCount === 1 ? '' : 's'} via ${usedProvider}.`
          : `Sent to ${sentCount} subscriber${sentCount === 1 ? '' : 's'}, ${failedCount} failed (${lastErrorReason || 'provider limit'}).`,
    });
  });

  // Admin Analytics Summary & Spam Protection Metrics
  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    res.json(buildAnalyticsSummary());
  });

  app.get('/api/admin/spam-protection', requireAdmin, (_req, res) => {
    res.json(buildSpamProtectionStats(SPAM_STATS_FILE));
  });

  // Admin Email Management System (Gmail OAuth Proxy + Compose/Reply/Forward + Email History)
  app.get('/api/admin/emails/status', requireAdmin, (_req, res) => {
    res.json(buildEmailSystemStatus());
  });

  app.get('/api/admin/emails/history', requireAdmin, (_req, res) => {
    res.json(readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE));
  });

  app.delete('/api/admin/emails/history/:id', requireAdmin, (req, res) => {
    const next = readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE).filter(
      (item) => item.id !== req.params.id
    );
    writeJsonFile(EMAIL_HISTORY_FILE, next);
    res.json({ ok: true });
  });

  app.get('/api/admin/gmail/messages', requireAdmin, async (req, res) => {
    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    const check = await verifyGmailAccessToken(gmailToken);
    if (!check.ok) {
      res.status(check.status).json({ errorCode: 'GMAIL_AUTH_REQUIRED', error: check.error });
      return;
    }
    if (check.email && check.email !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        errorCode: 'GMAIL_ACCOUNT_MISMATCH',
        error: `Connected Google account (${check.email}) does not match authorized owner Gmail (${OWNER_ADMIN_EMAIL}).`,
      });
      return;
    }

    const boxParam = String(req.query.box || 'inbox').toLowerCase();
    const box: 'inbox' | 'sent' | 'all' =
      boxParam === 'sent' ? 'sent' : boxParam === 'all' ? 'all' : 'inbox';
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 150) : '';
    const maxResults = Math.min(25, Math.max(1, Number(req.query.maxResults) || 15));

    try {
      const messages = await listGmailMessages({ accessToken: gmailToken, box, q, maxResults });
      res.json({ ok: true, connectedEmail: check.email, box, messages });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch Gmail messages.',
      });
    }
  });

  app.get('/api/admin/gmail/messages/:id', requireAdmin, async (req, res) => {
    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    const check = await verifyGmailAccessToken(gmailToken);
    if (!check.ok) {
      res.status(check.status).json({ errorCode: 'GMAIL_AUTH_REQUIRED', error: check.error });
      return;
    }
    if (check.email && check.email !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        errorCode: 'GMAIL_ACCOUNT_MISMATCH',
        error: `Connected Google account (${check.email}) does not match authorized owner Gmail (${OWNER_ADMIN_EMAIL}).`,
      });
      return;
    }

    try {
      const detail = await getGmailMessageDetail(gmailToken, req.params.id);
      res.json({ ok: true, message: detail });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to read email message.',
      });
    }
  });

  app.post('/api/admin/gmail/send', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {
      to?: string;
      subject?: string;
      body?: string;
      mode?: EmailActionMode;
      threadId?: string;
      inReplyToMessageId?: string;
      relatedId?: string;
    };

    const to = String(body.to || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 160);
    const subject = String(body.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 240);
    const messageBody = String(body.body || '').trim().slice(0, 15000);
    const mode: EmailActionMode =
      body.mode === 'reply' || body.mode === 'forward' ? body.mode : 'compose';
    const threadId = typeof body.threadId === 'string' ? body.threadId.trim().slice(0, 80) : undefined;
    const inReplyToMessageId =
      typeof body.inReplyToMessageId === 'string'
        ? body.inReplyToMessageId.replace(/[\r\n]+/g, ' ').trim().slice(0, 200)
        : undefined;
    const relatedId = typeof body.relatedId === 'string' ? body.relatedId.trim().slice(0, 80) : undefined;

    if (!EMAIL_REGEX.test(to)) {
      res.status(400).json({ error: 'Please provide a valid recipient email address.' });
      return;
    }
    if (!subject) {
      res.status(400).json({ error: 'Please enter an email subject.' });
      return;
    }
    if (!messageBody) {
      res.status(400).json({ error: 'Please write an email message body.' });
      return;
    }

    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    if (gmailToken) {
      const check = await verifyGmailAccessToken(gmailToken);
      if (!check.ok) {
        res.status(check.status).json({ errorCode: 'GMAIL_AUTH_REQUIRED', error: check.error });
        return;
      }
      if (check.email && check.email !== OWNER_ADMIN_EMAIL) {
        res.status(403).json({
          errorCode: 'GMAIL_ACCOUNT_MISMATCH',
          error: `Connected Google account (${check.email}) does not match authorized owner Gmail (${OWNER_ADMIN_EMAIL}).`,
        });
        return;
      }

      try {
        const sent = await sendEmailViaGmailApi({
          accessToken: gmailToken,
          from: `Ankur Mishra <${OWNER_ADMIN_EMAIL}>`,
          to,
          replyTo: OWNER_ADMIN_EMAIL,
          subject,
          body: messageBody,
          threadId,
          inReplyToMessageId,
        });

        const historyEntry = recordEmailHistory({
          mode,
          direction: 'outbound',
          sourceType: 'manual',
          relatedId,
          from: OWNER_ADMIN_EMAIL,
          to,
          replyTo: OWNER_ADMIN_EMAIL,
          subject,
          body: messageBody,
          threadId: sent.threadId,
          gmailMessageId: sent.id,
          provider: 'gmail_api',
          status: 'sent',
        });

        res.status(201).json({
          ok: true,
          provider: 'gmail_api',
          gmailMessageId: sent.id,
          threadId: sent.threadId,
          historyEntry,
          message: `Email sent directly from ${OWNER_ADMIN_EMAIL} via Gmail API.`,
        });
        return;
      } catch (err) {
        const errText = err instanceof Error ? err.message : 'Gmail send failed';
        recordEmailHistory({
          mode,
          direction: 'outbound',
          sourceType: 'manual',
          relatedId,
          from: OWNER_ADMIN_EMAIL,
          to,
          subject,
          body: messageBody,
          threadId,
          provider: 'gmail_api',
          status: 'failed',
          errorReason: errText,
        });
        res.status(502).json({ error: errText });
        return;
      }
    }

    // Fallback to backend SMTP / Brevo / Resend if configured on server
    const status = buildEmailSystemStatus();
    if (!status.smtpConfigured && !status.brevoConfigured && !status.resendConfigured) {
      res.status(400).json({
        error: `Please click "Sign in with Google" to connect ${OWNER_ADMIN_EMAIL} before sending emails (or configure BREVO_API_KEY / GMAIL_APP_PASSWORD on the server).`,
      });
      return;
    }

    const delivery = await dispatchEmailNotification({
      to,
      replyTo: OWNER_ADMIN_EMAIL,
      subject,
      text: messageBody,
      inReplyTo: inReplyToMessageId,
      references: inReplyToMessageId,
      html: `<div style="font-family:sans-serif;max-width:600px;padding:24px;color:#0B1221;line-height:1.6;">
        ${escapeHtml(messageBody).replace(/\n/g, '<br/>')}
      </div>`,
      referer: String(req.headers.origin || process.env.APP_URL || ''),
    });

    const historyEntry = recordEmailHistory({
      mode,
      direction: 'outbound',
      sourceType: 'manual',
      relatedId,
      from: OWNER_ADMIN_EMAIL,
      to,
      replyTo: OWNER_ADMIN_EMAIL,
      subject,
      body: messageBody,
      threadId,
      provider:
        delivery.provider === 'brevo' ||
        delivery.provider === 'gmail_smtp' ||
        delivery.provider === 'resend'
          ? delivery.provider
          : 'logged',
      status: delivery.sent ? 'sent' : 'failed',
      errorReason: delivery.errorReason,
    });

    if (!delivery.sent) {
      res.status(502).json({
        error:
          delivery.errorReason === 'gmail_app_password_required' || delivery.errorReason === 'gmail_auth_rejected'
            ? 'Gmail SMTP rejected the app password. Please sign in with Google in Email Management to send directly via Gmail.'
            : 'Unable to deliver email through backend SMTP. Please connect Gmail with Google.',
      });
      return;
    }

    res.status(201).json({
      ok: true,
      provider: delivery.provider,
      historyEntry,
      message: `Email sent to ${to} via ${delivery.provider}.`,
    });
  });

  // Deliver any unsent Contact / Job Enquiry / Meeting alerts straight into owner Gmail via connected OAuth
  app.post('/api/admin/gmail/sync-pending', requireAdmin, async (req, res) => {
    const gmailToken = String(req.headers['x-gmail-access-token'] || '').trim();
    const check = await verifyGmailAccessToken(gmailToken);
    if (!check.ok) {
      res.status(check.status).json({ errorCode: 'GMAIL_AUTH_REQUIRED', error: check.error });
      return;
    }
    if (check.email && check.email !== OWNER_ADMIN_EMAIL) {
      res.status(403).json({
        errorCode: 'GMAIL_ACCOUNT_MISMATCH',
        error: `Connected Google account (${check.email}) does not match authorized owner Gmail (${OWNER_ADMIN_EMAIL}).`,
      });
      return;
    }

    const history = readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE);
    const pendingIndices: number[] = [];
    for (let i = 0; i < history.length && pendingIndices.length < 15; i += 1) {
      if (history[i].direction === 'inbound_alert' && history[i].status !== 'sent') {
        pendingIndices.push(i);
      }
    }

    if (pendingIndices.length === 0) {
      res.json({
        ok: true,
        deliveredCount: 0,
        failedCount: 0,
        emailHistory: history,
        message: 'All visitor alerts are already delivered to your Gmail inbox.',
      });
      return;
    }

    let deliveredCount = 0;
    let failedCount = 0;
    for (const idx of pendingIndices) {
      const entry = history[idx];
      try {
        const sent = await sendEmailViaGmailApi({
          accessToken: gmailToken,
          from: `Ankur Mishra Portfolio <${OWNER_ADMIN_EMAIL}>`,
          to: OWNER_ADMIN_EMAIL,
          replyTo: EMAIL_REGEX.test(entry.replyTo || entry.from) ? entry.replyTo || entry.from : OWNER_ADMIN_EMAIL,
          subject: entry.subject,
          body: entry.body,
        });
        history[idx] = {
          ...entry,
          provider: 'gmail_api',
          status: 'sent',
          gmailMessageId: sent.id,
          threadId: sent.threadId,
          errorReason: undefined,
        };
        deliveredCount += 1;
      } catch (err) {
        history[idx] = {
          ...entry,
          errorReason: err instanceof Error ? err.message : 'Gmail API delivery failed',
        };
        failedCount += 1;
      }
    }

    writeJsonFile(EMAIL_HISTORY_FILE, history);
    res.json({
      ok: true,
      deliveredCount,
      failedCount,
      emailHistory: history,
      message:
        deliveredCount > 0
          ? `Delivered ${deliveredCount} pending visitor alert${deliveredCount === 1 ? '' : 's'} into ${OWNER_ADMIN_EMAIL} inbox.`
          : 'Could not deliver pending alerts to Gmail. Please reconnect Google and retry.',
    });
  });

  // Admin Full Portfolio Content & Submissions Backup (excludes secret auth hashes)
  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const { draft, hasSavedDraft } = readDraftPortfolio();
    const backup = {
      exportedAt: new Date().toISOString(),
      portfolio: readPortfolio(),
      hasSavedDraft,
      draft: hasSavedDraft ? draft : undefined,
      versions: readVersions(),
      messages: readJsonArray<ContactMessage>(MESSAGES_FILE),
      enquiries: readJsonArray<HireEnquiry>(ENQUIRIES_FILE),
      meetings: readJsonArray<MeetingRequest>(MEETINGS_FILE),
      testimonials: readJsonArray<TestimonialItem>(TESTIMONIALS_FILE),
      newsletter: readNewsletterSubscribers(),
      newsletterCampaigns: readJsonArray<NewsletterCampaignItem>(NEWSLETTER_CAMPAIGNS_FILE),
      emailHistory: readJsonArray<EmailHistoryItem>(EMAIL_HISTORY_FILE),
      analytics: buildAnalyticsSummary(),
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Ankur_Mishra_Portfolio_Backup_${todayKey()}.json"`
    );
    res.send(JSON.stringify(backup, null, 2));
  });

  // Unknown API endpoints return JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite / Static Frontend
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  // Centralized JSON Error Handler (malformed JSON, oversized payload, unexpected errors)
  app.use(
    (
      err: Error & { type?: string; status?: number },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      console.error('Unhandled server error:', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  );

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ankur Mishra Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
