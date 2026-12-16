const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function sanitizeUrl(raw: string | undefined | null, fallback = '#'): string {
  const val = String(raw || '').trim();
  if (!val) return fallback;
  if (val.startsWith('#') || (val.startsWith('/') && !val.startsWith('//'))) {
    return val;
  }
  try {
    const parsed = new URL(val);
    if (ALLOWED_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return val;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeCssColor(raw: string | undefined | null, fallback: string): string {
  const val = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(val)) return val;
  return fallback;
}

export function slugifyPagePath(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+/, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}
