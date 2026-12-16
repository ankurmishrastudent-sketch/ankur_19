import {
  Check,
  ContactRound,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Linkedin,
  Palette,
  QrCode,
  Share2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import type { ContactInfo, DesignSettings, ProfileInfo } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { downloadOwnerVCard } from '../utils/vcard.ts';
import { RevealSection } from './RevealSection.tsx';

interface MediaKitSectionProps {
  profile: ProfileInfo;
  contact: ContactInfo;
  design?: DesignSettings;
  kicker?: string;
  title?: string;
  subtitle?: string;
}

export function MediaKitSection({
  profile,
  contact,
  design,
  kicker = '11 — Media Kit & LinkedIn',
  title = 'Executive Media Kit, Brand Assets & LinkedIn',
  subtitle = 'Approved biographical summaries, visual identity palette, shareable QR code, and official LinkedIn profile for event organizers and recruiters.',
}: MediaKitSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [shareUrl, setShareUrl] = useState<string>('https://ankur-mishra-portfolio.ai.studio/');

  const ownerName = profile.fullName || 'Ankur Mishra';
  const linkedinHref = sanitizeUrl(contact.linkedinUrl, 'https://linkedin.com/in/ankur-mishra-359ab1416');
  const safePhoto = sanitizeUrl(profile.photoUrl, '');
  const initials = ownerName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const shortBio = `${ownerName} is a BBA student at the Indian Institute of Management Udaipur (IIM Udaipur) focused on business strategy, HRM, marketing & branding, entrepreneurship, and consulting.`;
  const standardBio = `${ownerName} is pursuing the Bachelor of Business Administration (BBA) at the Indian Institute of Management Udaipur. His core interests span business, management, marketing & branding, human resource management, entrepreneurship, and consulting.\n\nPreviously, he served as School House Discipline Captain (2024–2026) for Tagore House at PM SHRI Kendriya Vidyalaya, IIM Lucknow, and earned Second Position representing the Opposition Side in debate competition.`;

  const brandSwatches = [
    { name: 'Obsidian Canvas', hex: design?.bgDarkPrimary || '#07080A' },
    { name: 'Executive Charcoal', hex: design?.bgDarkSecondary || '#111318' },
    { name: 'Warm Ivory', hex: design?.bgLightPrimary || '#FAF8F3' },
    { name: 'Champagne Gold', hex: design?.accentDark || '#C9A96E' },
  ];

  useEffect(() => {
    const liveUrl = typeof window !== 'undefined' ? window.location.origin : shareUrl;
    setShareUrl(liveUrl);
    QRCode.toDataURL(liveUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#07080A', light: '#FAF8F3' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  const copyText = (key: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(null), 1800);
      })
      .catch(() => {});
  };

  const downloadMonogramSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="72" fill="#07080A"/>
  <rect x="24" y="24" width="464" height="464" rx="56" fill="none" stroke="#C9A96E" stroke-width="6"/>
  <text x="256" y="278" text-anchor="middle" font-family="Georgia, serif" font-size="172" font-weight="600" fill="#C9A96E">${initials}</text>
  <text x="256" y="392" text-anchor="middle" font-family="sans-serif" font-size="22" letter-spacing="8" fill="#FAF8F3">${ownerName.toUpperCase()}</text>
</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${ownerName.replace(/\s+/g, '_')}_Monogram.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return (
    <section
      id="media-kit"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-md">
                {subtitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Approved Bios, Identity Mark & Palette */}
            <div className="lg:col-span-7 space-y-6">
              <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                    Short Bio (Event / Panel Introduction)
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText('shortBio', shortBio)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    {copiedKey === 'shortBio' ? (
                      <Check className="w-3.5 h-3.5 exec-gold-text" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 exec-gold-text" />
                    )}
                    <span>{copiedKey === 'shortBio' ? 'Copied' : 'Copy Bio'}</span>
                  </button>
                </div>
                <p className="text-sm text-[#363A47] dark:text-[#D5D1C8] leading-relaxed">
                  {shortBio}
                </p>

                <div className="pt-5 border-t border-[#E2DACB] dark:border-[#242833] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                      Standard Executive Bio
                    </p>
                    <button
                      type="button"
                      onClick={() => copyText('standardBio', standardBio)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                    >
                      {copiedKey === 'standardBio' ? (
                        <Check className="w-3.5 h-3.5 exec-gold-text" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 exec-gold-text" />
                      )}
                      <span>{copiedKey === 'standardBio' ? 'Copied' : 'Copy Full Bio'}</span>
                    </button>
                  </div>
                  <div className="space-y-2.5 text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {standardBio.split('\n\n').map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                </div>
              </div>

              {/* Brand Swatches & Downloadable Assets */}
              <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text inline-flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Brand Colors &amp; Visual Assets</span>
                  </p>
                  <span className="text-xs font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                    {profile.tagline}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {brandSwatches.map((swatch) => (
                    <button
                      key={swatch.name}
                      type="button"
                      onClick={() => copyText(`hex-${swatch.hex}`, swatch.hex)}
                      className="p-3 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] text-left hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors cursor-pointer"
                    >
                      <div
                        className="w-full h-8 rounded-lg border border-[#E2DACB]/80 dark:border-[#242833] mb-2"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <p className="text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3] truncate">
                        {swatch.name}
                      </p>
                      <p className="font-mono-tabular text-[11px] exec-gold-text">
                        {copiedKey === `hex-${swatch.hex}` ? 'Copied!' : swatch.hex}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={downloadMonogramSvg}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                    <span>Download Monogram SVG</span>
                  </button>

                  {safePhoto && (
                    <a
                      href={safePhoto}
                      download={`${ownerName.replace(/\s+/g, '_')}_Portrait`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                    >
                      <Download className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                      <span>Official Portrait</span>
                    </a>
                  )}

                  <a
                    href="/api/profile/download"
                    download="Ankur_Mishra_Professional_Profile.pdf"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                  >
                    <FileDown className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                    <span>Profile Sheet PDF</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => downloadOwnerVCard(profile, contact)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    <ContactRound className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                    <span>Save vCard (.vcf)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: LinkedIn Integration & Social Share Preview Card */}
            <div className="lg:col-span-5 space-y-6">
              {/* LinkedIn Executive Card */}
              <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl border border-[#C9A96E]/55 bg-[#F1ECE2] dark:bg-[#07080A] flex items-center justify-center exec-gold-text font-editorial text-xl font-semibold shrink-0">
                      {initials}
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                        {ownerName}
                      </h3>
                      <p className="text-xs text-[#646978] dark:text-[#A4A8B4]">
                        {contact.linkedinHandle}
                      </p>
                    </div>
                  </div>
                  <Linkedin className="w-5 h-5 exec-gold-text shrink-0" aria-hidden="true" />
                </div>

                <p className="text-xs sm:text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                  BBA Student at Indian Institute of Management Udaipur · Focused on HRM, Marketing &amp; Branding, Entrepreneurship, Consulting, and Management.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg hover:opacity-92 transition-opacity"
                  >
                    <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Connect on LinkedIn</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>

                  <a
                    href={linkedInShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                  >
                    <Share2 className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                    <span>Share on LinkedIn</span>
                  </a>
                </div>
              </div>

              {/* QR Share + Live Social Preview */}
              <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text inline-flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Social Share Preview &amp; QR</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText('portfolioUrl', shareUrl)}
                    className="text-xs font-medium exec-gold-text hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'portfolioUrl' ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'portfolioUrl' ? 'Link Copied' : 'Copy URL'}</span>
                  </button>
                </div>

                {/* Authentic Social Metadata Card Preview */}
                <div className="p-4 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] space-y-1.5">
                  <p className="font-mono-tabular text-[11px] text-[#646978] dark:text-[#8E93A1] truncate">
                    {shareUrl}
                  </p>
                  <p className="font-display text-sm font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                    {ownerName} — {profile.tagline}
                  </p>
                  <p className="text-xs text-[#545968] dark:text-[#A4A8B4] line-clamp-2">
                    {profile.introduction}
                  </p>
                </div>

                {qrDataUrl && (
                  <div className="pt-2 flex items-center gap-4">
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${ownerName} portfolio`}
                      className="w-24 h-24 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] p-1 shrink-0"
                    />
                    <div className="space-y-2 text-xs">
                      <p className="font-medium text-[#0D0F14] dark:text-[#FAF8F3] inline-flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                        <span>Scan for Mobile Dossier</span>
                      </p>
                      <p className="text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                        Use for visiting cards, slide decks, or seminar introductions.
                      </p>
                      <a
                        href={qrDataUrl}
                        download={`${ownerName.replace(/\s+/g, '_')}_Portfolio_QR.png`}
                        className="inline-flex items-center gap-1 font-semibold exec-gold-text hover:underline"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>Download QR PNG</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
