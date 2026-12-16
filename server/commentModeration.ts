import crypto from 'crypto';
import type express from 'express';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import type { BlockedOffender, ModerationLogEntry } from '../src/types/portfolio.ts';

export interface CommentModerationOutcome {
  allowed: boolean;
  severity: 'none' | 'low' | 'medium' | 'high';
  categories: string[];
  reason: string;
  politeMessage: string;
  source: 'ai_and_rules' | 'rules';
}

const OFFENSE_STRIKE_WINDOW_MS = 24 * 60 * 60 * 1000;
const AUTO_BLOCK_STRIKE_THRESHOLD = 3;
const AUTO_BLOCK_DURATION_MS = 24 * 60 * 60 * 1000;
const APPEAL_TOKEN_TTL_MS = 60 * 60 * 1000;

const strikeTracker = new Map<string, number[]>();

// Multilingual obfuscation normalizer: converts leetspeak, removes mid-word separators,
// and collapses deliberately spaced single-letter profanity while preserving normal word boundaries.
function normalizeForObfuscationCheck(input: string): {
  spaced: string;
  collapsed: string;
  deduped: string;
} {
  const lowered = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

  const deLeeted = lowered
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/0/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[$5]/g, 's')
    .replace(/7/g, 't')
    .replace(/([a-z\u0900-\u097f])[.*_~`^/\\-]+(?=[a-z\u0900-\u097f])/g, '$1')
    .replace(/[*#_~`^]/g, '');

  const cleanedSpaces = deLeeted
    .replace(/[^a-z0-9\u0900-\u097f\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Merge spaced single-letter sequences like "c h u t i y a" -> "chutiya" while keeping outer word boundaries
  const spaced = cleanedSpaces
    .replace(/(?:^|\s)([a-z](?:\s+[a-z]){2,})(?=\s|$)/g, (full, seq: string) => {
      const lead = full.startsWith(' ') ? ' ' : '';
      return `${lead}${seq.replace(/\s+/g, '')}`;
    })
    .replace(/([a-z])\1{2,}/g, '$1$1');

  const collapsed = deLeeted.replace(/[^a-z0-9\u0900-\u097f]+/g, '');
  const deduped = collapsed.replace(/(.)\1{2,}/g, '$1$1');

  return { spaced, collapsed, deduped };
}

const ENGLISH_PROFANITY_PATTERNS: RegExp[] = [
  /\bf+u+c+k+/i,
  /\bmother\s*f+u+c+k+/i,
  /\bs+h+i+t+h+e+a+d+/i,
  /\bb+i+t+c+h+/i,
  /\ba+s+s+h+o+l+e+/i,
  /\bb+a+s+t+a+r+d+/i,
  /\bc+u+n+t+/i,
  /\bs+l+u+t+/i,
  /\bw+h+o+r+e+/i,
  /\bd+i+c+k+h+e+a+d+/i,
  /\bp+r+i+c+k+\b/i,
  /\br+e+t+a+r+d+/i,
  /\bf+a+g+g*o*t*/i,
  /\bn+i+g+g+(?:a|er)/i,
];

const HINGLISH_PROFANITY_PATTERNS: RegExp[] = [
  /\bc+h+u+t+i+y+a+/i,
  /\bc+h+o*o*t+i+y+a+/i,
  /\bb+h+o+s+d+i+/i,
  /\bb+h+o+s+a+d+/i,
  /\bb+s+d+k+\b/i,
  /\bb+k+l+\b/i,
  /\bm+a+d+a+r+c+h+o+d+/i,
  /\bm+c+\b/i,
  /\bb+h+e+n+c+h+o+d+/i,
  /\bb+e+h+e+n+c+h+o+d+/i,
  /\bb+c+\b/i,
  /\bg+a+n+d+u+/i,
  /\bg+a+a+n+d+/i,
  /\bh+a+r+a+m+i+/i,
  /\bh+a+r+a+m+k+h+o+r+/i,
  /\bk+a+m+i+n+a+/i,
  /\bk+a+m+i+n+e+/i,
  /\bk+u+t+t+(?:a|e|i)+/i,
  /\br+a+n+d+i+/i,
  /\bl+a+u+d+a+/i,
  /\bl+o+d+a+/i,
  /\bl+u+n+d+/i,
  /\bj+h+a+n+t+/i,
  /\bb+a+k+c+h+o+d+/i,
  /\bc+h+h+a+k+k+a+/i,
  /\bu+l+l+u+\s*k+a+\s*p+a+t+h+a+/i,
];

const DEVANAGARI_PROFANITY_PATTERNS: RegExp[] = [
  /चूतिय|चूतिया/,
  /भोसड़ी|भोसडी|भोसद/,
  /मादरचोद/,
  /बहनचोद/,
  /गांडू|गांड/,
  /हरामी|हरामखोर/,
  /रंडी|रांड/,
  /लौड़ा|लंड/,
  /कुत्ते|कुत्ती/,
  /कमीने|कमीना/,
  /बकचोद/,
];

const THREAT_HARASSMENT_PATTERNS: RegExp[] = [
  /\b(kill\s+you|murder\s+you|beat\s+you|hurt\s+you|rape\s+you|kys|go\s+die)\b/i,
  /\b(maar\s+dunga|jaan\s+se\s+maar|barbaad\s+kar\s+dunga|dekh\s+lunga\s+tujhe)\b/i,
  /(जान\s*से\s*मार|मार\s*दूँगा|बर्बाद\s*कर\s*दूँगा)/,
];

const MALICIOUS_INPUT_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /javascript:/i,
  /on(?:error|load|click|mouseover)\s*=/i,
  /(?:drop\s+table|union\s+select|or\s+1\s*=\s*1)/i,
  /https?:\/\/(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|cutt\.ly)\//i,
];

export function computeActorIdentity(
  req: express.Request,
  secret: string
): { clientHash: string; maskedActor: string } {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';
  const ua = String(req.headers['user-agent'] || '').slice(0, 120);
  const clientHash = crypto
    .createHmac('sha256', secret)
    .update(`${rawIp}|${ua}`)
    .digest('hex');
  return {
    clientHash,
    maskedActor: `Visitor-${clientHash.slice(0, 6).toUpperCase()}`,
  };
}

function readJsonList<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonList(filePath: string, data: unknown): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Non-fatal persistence safeguard
  }
}

export function isClientBlocked(
  blockedFile: string,
  clientHash: string
): BlockedOffender | null {
  const list = readJsonList<BlockedOffender>(blockedFile);
  const now = Date.now();
  const active = list.filter(
    (b) => b.permanent || !b.expiresAt || new Date(b.expiresAt).getTime() > now
  );
  if (active.length !== list.length) {
    writeJsonList(blockedFile, active);
  }
  return active.find((b) => b.clientHash === clientHash) || null;
}

export function recordModerationLog(
  logsFile: string,
  entry: Omit<ModerationLogEntry, 'id' | 'createdAt'>
): ModerationLogEntry {
  const full: ModerationLogEntry = {
    ...entry,
    id: `mod_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    createdAt: new Date().toISOString(),
  };
  const existing = readJsonList<ModerationLogEntry>(logsFile);
  writeJsonList(logsFile, [full, ...existing].slice(0, 200));
  return full;
}

export function registerOffenseAndMaybeBlock(params: {
  blockedFile: string;
  logsFile: string;
  clientHash: string;
  maskedActor: string;
  authorName: string;
  reason: string;
}): BlockedOffender | null {
  const now = Date.now();
  const cutoff = now - OFFENSE_STRIKE_WINDOW_MS;
  const recent = (strikeTracker.get(params.clientHash) || []).filter((ts) => ts > cutoff);
  recent.push(now);
  strikeTracker.set(params.clientHash, recent);

  if (strikeTracker.size > 2000) {
    for (const [k, v] of strikeTracker.entries()) {
      if (v.every((ts) => ts <= cutoff)) strikeTracker.delete(k);
    }
  }

  if (recent.length < AUTO_BLOCK_STRIKE_THRESHOLD) {
    return null;
  }

  const list = readJsonList<BlockedOffender>(params.blockedFile);
  const existingIdx = list.findIndex((b) => b.clientHash === params.clientHash);
  const blocker: BlockedOffender = {
    id: existingIdx >= 0 ? list[existingIdx].id : `blk_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    clientHash: params.clientHash,
    maskedActor: params.maskedActor,
    reason: params.reason || 'Repeated abusive or spam comment attempts',
    strikes: recent.length,
    blockedBy: 'auto',
    permanent: false,
    blockedAt: new Date().toISOString(),
    expiresAt: new Date(now + AUTO_BLOCK_DURATION_MS).toISOString(),
  };

  if (existingIdx >= 0) list[existingIdx] = blocker;
  else list.unshift(blocker);
  writeJsonList(params.blockedFile, list);

  recordModerationLog(params.logsFile, {
    clientHash: params.clientHash,
    maskedActor: params.maskedActor,
    authorName: params.authorName || 'Visitor',
    excerpt: 'Automatic temporary restriction after repeated flagged submissions.',
    decision: 'auto_blocked',
    severity: 'high',
    categories: ['repeat_offender'],
    reason: blocker.reason,
    source: 'rules',
  });

  return blocker;
}

export function signAppealToken(
  testimonialId: string,
  clientHash: string,
  secret: string
): string {
  const payload = Buffer.from(
    JSON.stringify({ testimonialId, clientHash, exp: Date.now() + APPEAL_TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAppealToken(
  token: string,
  secret: string
): { testimonialId: string; clientHash: string } | null {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      testimonialId?: string;
      clientHash?: string;
      exp?: number;
    };
    if (
      typeof parsed.testimonialId === 'string' &&
      typeof parsed.clientHash === 'string' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    ) {
      return { testimonialId: parsed.testimonialId, clientHash: parsed.clientHash };
    }
  } catch {
    return null;
  }
  return null;
}

function runDeterministicModeration(fields: string[]): {
  flagged: boolean;
  severity: 'none' | 'low' | 'medium' | 'high';
  categories: string[];
  reason: string;
} {
  const rawCombined = fields.join(' ').trim();
  if (!rawCombined) {
    return { flagged: false, severity: 'none', categories: [], reason: '' };
  }

  const norm = normalizeForObfuscationCheck(rawCombined);
  const surfaces = [rawCombined.toLowerCase(), norm.spaced, norm.collapsed, norm.deduped];
  const categories = new Set<string>();

  for (const pat of MALICIOUS_INPUT_PATTERNS) {
    if (pat.test(rawCombined)) {
      categories.add('malicious_payload_or_suspicious_link');
    }
  }

  for (const pat of THREAT_HARASSMENT_PATTERNS) {
    if (surfaces.some((s) => pat.test(s))) {
      categories.add('threats_or_harassment');
    }
  }

  for (const pat of ENGLISH_PROFANITY_PATTERNS) {
    if (pat.test(norm.spaced)) {
      categories.add('profanity_english');
    }
  }

  for (const pat of HINGLISH_PROFANITY_PATTERNS) {
    if (pat.test(norm.spaced)) {
      categories.add('profanity_hinglish');
    }
  }

  for (const pat of DEVANAGARI_PROFANITY_PATTERNS) {
    if (pat.test(rawCombined)) {
      categories.add('profanity_hindi');
    }
  }

  const list = Array.from(categories);
  if (list.length === 0) {
    return { flagged: false, severity: 'none', categories: [], reason: '' };
  }

  const isHigh =
    list.includes('threats_or_harassment') ||
    list.includes('malicious_payload_or_suspicious_link') ||
    list.length >= 2;

  return {
    flagged: true,
    severity: isHigh ? 'high' : 'medium',
    categories: list,
    reason: list.includes('malicious_payload_or_suspicious_link')
      ? 'Detected unsafe script pattern or shortened promotional link.'
      : list.includes('threats_or_harassment')
        ? 'Detected threatening, intimidating, or harassing phrasing.'
        : 'Detected abusive or vulgar language.',
  };
}

export async function moderatePortfolioComment(params: {
  authorName: string;
  authorRole: string;
  organization: string;
  quote: string;
  geminiClient: GoogleGenAI | null;
}): Promise<CommentModerationOutcome> {
  const combinedFields = [
    params.authorName,
    params.authorRole,
    params.organization,
    params.quote,
  ];

  // 1. Deterministic multilingual + obfuscation pass
  const deterministic = runDeterministicModeration(combinedFields);
  if (deterministic.flagged) {
    return {
      allowed: false,
      severity: deterministic.severity,
      categories: deterministic.categories,
      reason: deterministic.reason,
      politeMessage:
        'Thank you for visiting. Your comment could not be published because our safety filter detected abusive language, threats, or unsafe links. Respectful constructive feedback is always welcome—you may edit your text or submit a moderation appeal below.',
      source: 'rules',
    };
  }

  // 2. Contextual AI classification (detects subtle Hindi/Hinglish/English harassment & disguised phrasing while preserving constructive criticism)
  if (!params.geminiClient) {
    return {
      allowed: true,
      severity: 'none',
      categories: [],
      reason: 'Passed safety screening.',
      politeMessage: '',
      source: 'rules',
    };
  }

  try {
    const response = await params.geminiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        'Classify this visitor testimonial/comment submitted to a personal portfolio website.',
        'Evaluate Hindi, English, and Hinglish text including disguised spellings or spaced characters.',
        'IMPORTANT: Respectful constructive criticism (e.g. "Needs more case studies", "Design can be cleaner") MUST be allowed (`shouldBlock: false`, `isConstructiveCriticism: true`).',
        'Only set `shouldBlock: true` for profanity, vulgarity, slurs, hate speech, threats, targeted harassment/insults, spam, or phishing.',
        '',
        `Author Name: ${params.authorName}`,
        `Role: ${params.authorRole}`,
        `Organization: ${params.organization || 'Not provided'}`,
        `Comment Text: ${params.quote}`,
      ].join('\n'),
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shouldBlock: { type: Type.BOOLEAN },
            isConstructiveCriticism: { type: Type.BOOLEAN },
            severity: { type: Type.STRING, enum: ['none', 'low', 'medium', 'high'] },
            categories: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            reason: { type: Type.STRING },
            politeVisitorMessage: { type: Type.STRING },
          },
          required: ['shouldBlock', 'isConstructiveCriticism', 'severity', 'categories', 'reason'],
        },
      },
    });

    const raw = (response.text || '').trim();
    if (raw) {
      const parsed = JSON.parse(raw) as {
        shouldBlock?: boolean;
        isConstructiveCriticism?: boolean;
        severity?: 'none' | 'low' | 'medium' | 'high';
        categories?: string[];
        reason?: string;
        politeVisitorMessage?: string;
      };
      if (parsed.shouldBlock && !parsed.isConstructiveCriticism) {
        const cats = Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories.slice(0, 5)
          : ['policy_violation'];
        return {
          allowed: false,
          severity: parsed.severity && parsed.severity !== 'none' ? parsed.severity : 'medium',
          categories: cats,
          reason: parsed.reason || 'Flagged by AI content safety moderation.',
          politeMessage:
            parsed.politeVisitorMessage ||
            'Your comment was paused by our automated moderation assistant because it appeared disrespectful, abusive, or unsafe. Constructive feedback is genuinely welcome—if you believe this was flagged by mistake, please submit a moderation appeal below.',
          source: 'ai_and_rules',
        };
      }
    }
  } catch {
    // Fail gracefully back to deterministic screening + mandatory owner approval queue
  }

  return {
    allowed: true,
    severity: 'none',
    categories: [],
    reason: 'Cleared AI & rule-based safety screening.',
    politeMessage: '',
    source: 'ai_and_rules',
  };
}
