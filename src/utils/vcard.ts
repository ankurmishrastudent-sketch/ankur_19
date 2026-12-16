import type { ContactInfo, ProfileInfo } from '../types/portfolio.ts';

function escapeVCard(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function downloadOwnerVCard(
  profile: Partial<ProfileInfo>,
  contact: Partial<ContactInfo>
): void {
  const fullName = (profile.fullName || contact.name || 'Ankur Mishra').trim();
  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || fullName;
  const lastName = parts.slice(1).join(' ');
  const org = (profile.institution || 'IIM Udaipur').trim();
  const title = (profile.headline || 'BBA (Entrepreneurship) Student').trim();
  const phone = (contact.phone || '+91 9651863811').trim();
  const email = (contact.email || 'ankurmishrastudent@gmail.com').trim();
  const location = (contact.location || 'Lucknow, Uttar Pradesh, India').trim();
  const website = typeof window !== 'undefined' ? window.location.origin : '';
  const linkedin = (contact.linkedinUrl || '').trim();

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCard(fullName)}`,
    `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
    `ORG:${escapeVCard(org)}`,
    `TITLE:${escapeVCard(title)}`,
    phone ? `TEL;TYPE=CELL,VOICE:${phone}` : '',
    email ? `EMAIL;TYPE=INTERNET:${email}` : '',
    location ? `ADR;TYPE=HOME:;;${escapeVCard(location)};;;;` : '',
    website ? `URL:${website}` : '',
    linkedin ? `URL:${linkedin}` : '',
    `NOTE:${escapeVCard(`${title} | ${org}`)}`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([lines], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = fullName.replace(/[^a-zA-Z0-9]+/g, '_') || 'Contact';
  link.href = url;
  link.download = `${slug}.vcf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
