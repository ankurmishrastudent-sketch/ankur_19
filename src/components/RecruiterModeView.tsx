import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Check,
  ContactRound,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Printer,
  Shield,
} from 'lucide-react';
import { useState } from 'react';
import { OFFICIAL_CV_FLIPLINK_URL, PORTFOLIO_INTERESTS } from '../data/defaultPortfolio.ts';
import type { PortfolioData } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { downloadOwnerVCard } from '../utils/vcard.ts';

interface RecruiterModeViewProps {
  portfolio: PortfolioData;
  onExit: () => void;
  onTrackCvEvent?: (type: 'cv_open' | 'cv_download') => void;
}

export function RecruiterModeView({
  portfolio,
  onExit,
  onTrackCvEvent,
}: RecruiterModeViewProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
  const flipLinkUrl = sanitizeUrl(portfolio.contact.cvFlipLinkUrl, OFFICIAL_CV_FLIPLINK_URL);
  const linkedinHref = sanitizeUrl(portfolio.contact.linkedinUrl, 'https://linkedin.com/in/ankur-mishra-359ab1416');
  const resumeHref = sanitizeUrl(portfolio.contact.resumeFileUrl, '/api/resume/download');
  const projects = Array.isArray(portfolio.projects) ? portfolio.projects : [];
  const coursework = (portfolio.journey || []).filter(
    (j) => j.category === 'Courses & Learning' || j.organization.toLowerCase().includes('harvard')
  );

  const plainBrief = [
    `${ownerName} — ${portfolio.profile.headline}`,
    `${portfolio.profile.institution}`,
    '',
    'EDUCATION:',
    ...(portfolio.education || []).map((e) => `• ${e.degree} — ${e.institution} (${e.period})`),
    '',
    'FOCUS DOMAINS:',
    PORTFOLIO_INTERESTS.slice(0, 6).join(' · '),
    '',
    'VERIFIED LEADERSHIP & ACHIEVEMENTS:',
    ...(portfolio.leadership || []).map((l) => `• ${l.title} (${l.context})`),
    '',
    'CONTACT:',
    `Email: ${portfolio.contact.email} | Phone: ${portfolio.contact.phone}`,
    `LinkedIn: ${linkedinHref}`,
    `Official FlipLink CV: ${flipLinkUrl}`,
  ].join('\n');

  const handleCopyBrief = () => {
    navigator.clipboard
      ?.writeText(plainBrief)
      .then(() => {
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <section
      aria-label="Recruiter Executive Overview"
      className="min-h-screen cms-bg-primary py-8 sm:py-12"
    >
      <div className="cms-container mx-auto px-5 sm:px-8 space-y-6">
        {/* Recruiter Action Toolbar */}
        <div className="cms-card p-4 sm:p-5 border border-[#C9A96E]/50 exec-glass flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
              <span>Exit Recruiter Mode</span>
            </button>
            <div>
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] exec-gold-text">
                Recruiter Executive View
              </p>
              <p className="text-xs text-[#646978] dark:text-[#A4A8B4]">
                Concise single-page evaluation summary — verified facts only
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={resumeHref}
              download={portfolio.contact.resumeDownloadName || 'Ankur_Mishra_Resume.pdf'}
              onClick={() => onTrackCvEvent?.('cv_download')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cms-accent-bg"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </a>

            <a
              href={flipLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrackCvEvent?.('cv_open')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#C9A96E]/60 bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#C9A96E]"
            >
              <BookOpen className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
              <span>FlipLink CV</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#2B303D] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
              <span>Print Brief</span>
            </button>

            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#2B303D] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
            >
              {copiedSummary ? (
                <Check className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
              )}
              <span>{copiedSummary ? 'Copied Summary' : 'Copy Brief'}</span>
            </button>
          </div>
        </div>

        {/* Structured Single-Screen Executive Dossier */}
        <div className="cms-card border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] p-6 sm:p-10 shadow-xl">
          {/* Header Block */}
          <div className="pb-6 mb-7 border-b border-[#E2DACB] dark:border-[#242833] flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <p className="font-mono-tabular text-xs uppercase tracking-[0.2em] exec-gold-text mb-2">
                Candidate Overview · IIM Udaipur
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0D0F14] dark:text-[#FAF8F3]">
                {ownerName}
              </h1>
              <p className="font-editorial italic text-xl exec-gold-text mt-1">
                {portfolio.profile.tagline}
              </p>
              <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] mt-3 max-w-2xl leading-relaxed">
                {portfolio.profile.introduction}
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-[#4A4E5D] dark:text-[#C5C0B6] shrink-0">
              <p className="inline-flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <a href={`mailto:${portfolio.contact.email}`} className="hover:underline">
                  {portfolio.contact.email}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <a href={`tel:${portfolio.contact.phone}`} className="hover:underline">
                  {portfolio.contact.phone}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <span>{portfolio.contact.location}</span>
              </p>
              <p className="flex items-center gap-2">
                <Linkedin className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <a href={linkedinHref} target="_blank" rel="noopener noreferrer" className="exec-gold-text hover:underline">
                  {portfolio.contact.linkedinHandle}
                </a>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Rail: Target Domains, Skills, Languages */}
            <div className="lg:col-span-4 space-y-6">
              <div>
                <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3">
                  Core Career Focus Areas
                </h2>
                <ul className="space-y-1.5 text-sm text-[#2B303D] dark:text-[#D5D1C8]">
                  <li>· Human Resource Management (HRM)</li>
                  <li>· Marketing &amp; Branding</li>
                  <li>· Entrepreneurship</li>
                  <li>· Consulting</li>
                  <li>· Business Management &amp; Strategy</li>
                </ul>
              </div>

              <div className="pt-5 border-t border-[#E2DACB] dark:border-[#242833]">
                <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3">
                  Competencies
                </h2>
                <div className="space-y-2.5">
                  {(portfolio.skills || []).map((sk) => (
                    <div key={sk.id} className="text-xs">
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{sk.name}</p>
                      <p className="text-[#646978] dark:text-[#A4A8B4]">{sk.category}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-[#E2DACB] dark:border-[#242833]">
                <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-2">
                  Languages &amp; Quick Save
                </h2>
                <p className="text-sm text-[#2B303D] dark:text-[#D5D1C8] mb-3">
                  Hindi · English
                </p>
                <button
                  type="button"
                  onClick={() => downloadOwnerVCard(portfolio.profile, portfolio.contact)}
                  className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                >
                  <ContactRound className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                  <span>Save Contact (.vcf)</span>
                </button>
              </div>
            </div>

            {/* Right Column: Education, Leadership, Honours, Coursework, Projects */}
            <div className="lg:col-span-8 space-y-7">
              <div>
                <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3 inline-flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Academic Background</span>
                </h2>
                <div className="space-y-4">
                  {(portfolio.education || []).map((edu) => (
                    <div
                      key={edu.id}
                      className="p-4 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/60 dark:bg-[#07080A]"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                          {edu.institution}
                        </h3>
                        <span className="font-mono-tabular text-xs exec-gold-text">{edu.period}</span>
                      </div>
                      <p className="text-sm font-medium text-[#2B303D] dark:text-[#D5D1C8] mt-0.5">
                        {edu.degree}
                      </p>
                      {edu.details && (
                        <p className="text-xs text-[#646978] dark:text-[#A4A8B4] mt-1.5 leading-relaxed">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3 inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Verified Leadership &amp; Debate Achievements</span>
                </h2>
                <div className="space-y-3">
                  {(portfolio.leadership || []).map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/60 dark:bg-[#07080A]"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                          {item.title}
                        </h3>
                        {item.period && (
                          <span className="font-mono-tabular text-xs exec-gold-text">{item.period}</span>
                        )}
                      </div>
                      <p className="text-xs text-[#646978] dark:text-[#A4A8B4] mt-0.5">{item.context}</p>
                      <p className="text-xs text-[#363A47] dark:text-[#C5C0B6] mt-1.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {coursework.length > 0 && (
                <div>
                  <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3 inline-flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Structured Coursework</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {coursework.map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/60 dark:bg-[#07080A]"
                      >
                        <p className="font-mono-tabular text-[11px] exec-gold-text">{c.period}</p>
                        <p className="text-sm font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                          {c.title}
                        </p>
                        <p className="text-xs text-[#646978] dark:text-[#A4A8B4] mt-1">
                          {c.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {projects.length > 0 && (
                <div>
                  <h2 className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text mb-3 inline-flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Published Projects &amp; Case Studies</span>
                  </h2>
                  <div className="space-y-3">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/60 dark:bg-[#07080A]"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                            {p.title}
                          </p>
                          <span className="font-mono-tabular text-xs exec-gold-text">
                            {p.category}
                          </span>
                        </div>
                        <p className="text-xs text-[#4A4E5D] dark:text-[#C5C0B6] mt-1">
                          {p.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
