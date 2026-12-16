import { ArrowUpRight, Compass, FileText, HelpCircle, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getLegalPolicies } from '../data/legalPolicies.ts';
import type { PortfolioData } from '../types/portfolio.ts';

export type LegalDocType = 'privacy' | 'terms' | 'policies' | 'help' | 'sitemap' | null;

interface LegalModalProps {
  docType: LegalDocType;
  ownerName: string;
  ownerEmail: string;
  portfolio?: PortfolioData;
  onNavigate?: (href: string) => void;
  onClose: () => void;
}

export function LegalModal({
  docType,
  ownerName,
  ownerEmail,
  portfolio,
  onNavigate,
  onClose,
}: LegalModalProps) {
  const [policyTab, setPolicyTab] = useState<'privacy' | 'terms' | 'authenticity'>('privacy');

  useEffect(() => {
    if (docType === 'privacy') setPolicyTab('privacy');
    else if (docType === 'terms') setPolicyTab('terms');
    else if (docType === 'policies') setPolicyTab('privacy');
  }, [docType]);

  useEffect(() => {
    if (!docType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  const isPoliciesView = docType === 'privacy' || docType === 'terms' || docType === 'policies';

  const modalTitle =
    docType === 'sitemap'
      ? 'Portfolio Sitemap'
      : docType === 'help'
        ? 'Help & Navigation Guide'
        : docType === 'policies'
          ? 'Website Policies'
          : docType === 'privacy'
            ? 'Privacy Policy'
            : 'Terms & Conditions';

  const visibleSections = [
    { id: 'top', label: '01 — Hero & Introduction', href: '#top' },
    ...((portfolio?.builtInSections || [])
      .filter((s) => s.visible !== false)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
      .map((s) => ({
        id: s.id,
        label: s.kicker ? `${s.kicker}: ${s.name}` : s.name,
        href: s.id === 'resume' ? '#resume' : `#${s.id}`,
      }))),
    ...((portfolio?.customSections || [])
      .filter((s) => s.visible !== false)
      .map((s) => ({
        id: s.id,
        label: s.title,
        href: `#${s.anchorId}`,
      }))),
  ];

  const projects = portfolio?.projects || [];
  const customPages = (portfolio?.customPages || []).filter((p) => p.published);

  const jumpTo = (href: string) => {
    onClose();
    if (onNavigate) {
      onNavigate(href);
    } else if (href.startsWith('#')) {
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.location.href = href;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2DACB] dark:border-[#242833] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {docType === 'sitemap' ? (
              <Compass className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            ) : docType === 'help' ? (
              <HelpCircle className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            ) : isPoliciesView ? (
              <ShieldCheck className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            ) : (
              <FileText className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            )}
            <h2
              id="legal-modal-title"
              className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3]"
            >
              {modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#454A56] dark:text-[#B4BAC5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isPoliciesView && (
          <div className="px-6 py-2.5 border-b border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms & Conditions' },
                { id: 'authenticity', label: 'Content & Moderation Policy' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPolicyTab(tab.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  policyTab === tab.id
                    ? 'cms-accent-bg'
                    : 'text-[#454A56] dark:text-[#B4BAC5] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-relaxed">
          {docType === 'sitemap' ? (
            <div className="space-y-6">
              <p className="text-xs text-[#5B606E] dark:text-[#969BA6]">
                Structured index of all active sections, documents, and pages on {ownerName}&apos;s portfolio.
              </p>

              <div>
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C9A96E] mb-3">
                  Main Portfolio Sections
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {visibleSections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpTo(sec.href)}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] text-left text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                    >
                      <span className="truncate">{sec.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#9A7B3E] dark:text-[#C9A96E]" />
                    </button>
                  ))}
                </div>
              </div>

              {projects.length > 0 && (
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C9A96E] mb-3">
                    Case Studies &amp; Projects
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => jumpTo(`/projects/${encodeURIComponent(p.id)}`)}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] text-left text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                      >
                        <span className="truncate">{p.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#9A7B3E] dark:text-[#C9A96E]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {customPages.length > 0 && (
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C9A96E] mb-3">
                    Additional Pages
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {customPages.map((pg) => (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => jumpTo(`/${pg.slug}`)}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] text-left text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                      >
                        <span className="truncate">{pg.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#9A7B3E] dark:text-[#C9A96E]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C9A96E] mb-3">
                  Legal &amp; Website Policies
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {getLegalPolicies(ownerName, ownerEmail).map((pol) => (
                    <button
                      key={pol.slug}
                      type="button"
                      onClick={() => jumpTo(`/${pol.slug}`)}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] text-left text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                    >
                      <span className="truncate">{pol.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#9A7B3E] dark:text-[#C9A96E]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : docType === 'help' ? (
            <div className="space-y-4">
              <p>
                Welcome to the official portfolio of <strong>{ownerName}</strong>. Here is a quick guide to navigating and interacting with the website:
              </p>
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A]">
                  <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                    Quick Search &amp; Navigation (Ctrl / Cmd + K)
                  </p>
                  <p className="text-xs text-[#5B606E] dark:text-[#969BA6] mt-1">
                    Press Ctrl+K (Windows/Linux) or Cmd+K (Mac) or use the search icon in the top bar to jump instantly to any section, skill, project, or essay.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A]">
                  <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                    Viewing the Official FlipLink CV
                  </p>
                  <p className="text-xs text-[#5B606E] dark:text-[#969BA6] mt-1">
                    Open Section 08 to inspect the interactive FlipLink CV directly on the page or open it in a dedicated full-screen browser tab.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A]">
                  <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                    Accessibility, Language &amp; Theme
                  </p>
                  <p className="text-xs text-[#5B606E] dark:text-[#969BA6] mt-1">
                    Switch seamlessly between English and हिन्दी or between Dark and Light display modes using the top navigation controls.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A]">
                  <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                    Feedback, Meetings &amp; Support
                  </p>
                  <p className="text-xs text-[#5B606E] dark:text-[#969BA6] mt-1">
                    Use the Contact section to book a meeting or send an enquiry, or write directly to{' '}
                    <a href={`mailto:${ownerEmail}`} className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      {ownerEmail}
                    </a>.
                  </p>
                </div>
              </div>
            </div>
          ) : policyTab === 'privacy' ? (
            <>
              <p>
                This Privacy Policy outlines how personal information submitted on the personal portfolio of{' '}
                <strong>{ownerName}</strong> is collected, stored, and handled.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                1. Information You Provide
              </h3>
              <p>
                When you submit an enquiry, contact form message, meeting request, genuine feedback, or newsletter subscription, only the details you voluntarily enter (such as name, organisation, email address, phone number, and message) are stored.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                2. Purpose &amp; Confidentiality
              </h3>
              <p>
                Submitted information is used strictly to respond to your enquiries, coordinate requested meetings, review feedback, or share requested updates. Your details are never sold, rented, or shared with unauthorized third parties.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                3. Analytics &amp; Session Storage
              </h3>
              <p>
                Aggregate visitor counts, page views, and section engagement metrics are recorded anonymously without third-party advertising trackers. Theme and language preferences are saved locally in your browser.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                4. Data Requests
              </h3>
              <p>
                To request modification or deletion of any submitted enquiry or feedback, please email{' '}
                <a href={`mailto:${ownerEmail}`} className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                  {ownerEmail}
                </a>.
              </p>
            </>
          ) : policyTab === 'terms' ? (
            <>
              <p>
                By accessing and browsing this portfolio website owned by <strong>{ownerName}</strong>, you agree to the following terms and conditions.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                1. Portfolio Content &amp; Intellectual Property
              </h3>
              <p>
                All personal biographies, project summaries, insights essays, and CV references belong to {ownerName}. You may review and reference the official FlipLink CV for recruitment, collaboration, or academic evaluation purposes.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                2. Enquiries &amp; Collaboration
              </h3>
              <p>
                Submitting an enquiry or meeting request does not constitute a binding contract. Any internship, project, or collaboration begins only after mutual written confirmation.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                3. Acceptable Use &amp; Security
              </h3>
              <p>
                Unauthorized attempts to access restricted administrative routes, probe backend APIs, or submit automated spam enquiries are strictly prohibited.
              </p>
            </>
          ) : (
            <>
              <p>
                This website adheres to strict <strong>Authenticity &amp; Respectful Community Guidelines</strong> maintained by <strong>{ownerName}</strong>.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                1. Verified Information Only
              </h3>
              <p>
                All educational credentials, leadership roles, distinctions, and projects displayed on this portfolio represent genuine, verified records without fabricated affiliations or exaggerated metrics.
              </p>
              <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] pt-2">
                2. Constructive Feedback &amp; Moderation
              </h3>
              <p>
                Respectful constructive criticism and genuine reviews are always welcome. Automated server-side moderation screens out abusive language, harassment, spam links, and impersonation before publication, while providing a fair appeal and comment-reporting mechanism.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
