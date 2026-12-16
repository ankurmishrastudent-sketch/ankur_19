import {
  BookOpen,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  MapPin,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { OFFICIAL_CV_FLIPLINK_URL } from '../data/defaultPortfolio.ts';
import { useLanguage } from '../i18n/translations.ts';
import type {
  ContactInfo,
  EducationItem,
  JourneyItem,
  LeadershipItem,
  ProfileInfo,
  SkillItem,
} from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { RevealSection } from './RevealSection.tsx';

interface ResumeSectionProps {
  contact: ContactInfo;
  ownerName?: string;
  profile?: ProfileInfo;
  education?: EducationItem[];
  leadership?: LeadershipItem[];
  skills?: SkillItem[];
  journey?: JourneyItem[];
  aboutParagraphs?: string[];
  kicker?: string;
  title?: string;
  subtitle?: string;
  onTrackCvEvent?: (type: 'cv_open' | 'cv_download' | 'cv_preview') => void;
  onEnterRecruiterMode?: () => void;
}

export function ResumeSection({
  contact,
  ownerName = 'Ankur Mishra',
  profile,
  education = [],
  leadership = [],
  skills = [],
  journey = [],
  kicker = '08 — Smart Resume Centre & FlipLink CV',
  title = 'Academic Foundation, PDF Resume & Official FlipLink CV',
  subtitle,
  onTrackCvEvent,
  onEnterRecruiterMode,
}: ResumeSectionProps) {
  const { t } = useLanguage();
  const [viewerMode, setViewerMode] = useState<'fliplink' | 'executive'>('fliplink');

  const flipLinkUrl = sanitizeUrl(contact.cvFlipLinkUrl, OFFICIAL_CV_FLIPLINK_URL);
  const resumeHref = sanitizeUrl(contact.resumeFileUrl, '/api/resume/download');
  const resumePreviewHref = resumeHref.includes('?')
    ? `${resumeHref}&preview=1`
    : `${resumeHref}?preview=1`;

  const handlePrint = () => {
    setViewerMode('executive');
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <section
      id="resume"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-alt scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
                {title}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-2xl">
                {t.resume.lastUpdated}:{' '}
                <span className="font-mono-tabular">{contact.resumeUpdatedAt}</span> ·{' '}
                {subtitle ||
                  'Download the executive PDF resume, print a formatted one-page summary, or read the interactive FlipLink CV.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
              <a
                href={resumeHref}
                download={contact.resumeDownloadName || 'Ankur_Mishra_Resume.pdf'}
                onClick={() => onTrackCvEvent?.('cv_download')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg hover:opacity-92 transition-opacity whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF</span>
              </a>

              <a
                href={resumePreviewHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackCvEvent?.('cv_preview')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <span>Preview PDF</span>
              </a>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <span>Print CV</span>
              </button>

              <a
                href={flipLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackCvEvent?.('cv_open')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-[#C9A96E]/60 bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#C9A96E] whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <span>Open FlipLink CV</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>

              {onEnterRecruiterMode && (
                <button
                  type="button"
                  onClick={onEnterRecruiterMode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-[#9A7B3E]/45 dark:border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#181B24] exec-gold-text hover:border-[#C9A96E] cursor-pointer whitespace-nowrap"
                >
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Recruiter Mode</span>
                </button>
              )}
            </div>
          </div>

          {/* Education Foundation Strip */}
          {education.length > 0 && (
            <div id="education" className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8 scroll-mt-20">
              {education.map((edu, idx) => (
                <article
                  key={edu.id}
                  className="cms-card p-6 border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <span className="font-mono-tabular text-xs exec-gold-text">
                      08.{idx + 1} · {edu.period}
                    </span>
                    {edu.location && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#646978] dark:text-[#A4A8B4]">
                        <MapPin className="w-3 h-3 exec-gold-text" aria-hidden="true" />
                        <span>{edu.location}</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] inline-flex items-center gap-2 mb-1">
                    <GraduationCap className="w-4 h-4 exec-gold-text shrink-0" aria-hidden="true" />
                    <span>{edu.institution}</span>
                  </h3>
                  <p className="text-sm font-medium exec-gold-text mb-2">
                    {edu.degree}
                  </p>
                  {edu.details && (
                    <p className="text-xs text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                      {edu.details}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* Smart Resume Viewer Frame */}
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] overflow-hidden shadow-xl shadow-black/5 dark:shadow-black/40">
            {/* Viewer Control Toolbar with Mode Tabs */}
            <div className="px-5 py-3.5 border-b border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center justify-between gap-3 bg-[#F1ECE2] dark:bg-[#111318] no-print">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Resume viewer mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewerMode === 'fliplink'}
                  onClick={() => setViewerMode('fliplink')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    viewerMode === 'fliplink'
                      ? 'cms-accent-bg'
                      : 'text-[#4A4E5D] dark:text-[#C5C0B6] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Interactive FlipLink CV</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewerMode === 'executive'}
                  onClick={() => setViewerMode('executive')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    viewerMode === 'executive'
                      ? 'cms-accent-bg'
                      : 'text-[#4A4E5D] dark:text-[#C5C0B6] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Print-Ready Resume Sheet</span>
                </button>
              </div>

              <a
                href={flipLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackCvEvent?.('cv_open')}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold exec-gold-text hover:underline"
              >
                <span>Open Full Screen</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            {viewerMode === 'fliplink' ? (
              <div className="relative w-full h-[540px] sm:h-[660px] bg-[#EAE3D5] dark:bg-[#07080A]">
                <iframe
                  src={flipLinkUrl}
                  title={`${ownerName} Official FlipLink CV`}
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="p-6 sm:p-10 bg-[#FAF8F3] dark:bg-[#0B0D12] text-[#0D0F14] dark:text-[#FAF8F3] space-y-6">
                <div className="pb-5 border-b border-[#E2DACB] dark:border-[#242833] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight uppercase">
                      {ownerName}
                    </h3>
                    <p className="text-sm font-medium exec-gold-text mt-1">
                      {profile?.headline || 'Think Beyond. Build With Purpose.'} ·{' '}
                      {profile?.institution || 'BBA Student | IIM Udaipur'}
                    </p>
                  </div>
                  <div className="text-xs text-[#545968] dark:text-[#A4A8B4] space-y-0.5 sm:text-right">
                    <p>{contact.email} · {contact.phone}</p>
                    <p>{contact.location}</p>
                    <p>{contact.linkedinHandle}</p>
                  </div>
                </div>

                {profile?.introduction && (
                  <div>
                    <h4 className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text mb-1.5">
                      Profile Summary
                    </h4>
                    <p className="text-sm text-[#363A47] dark:text-[#D5D1C8] leading-relaxed">
                      {profile.introduction}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text mb-2.5">
                      Education
                    </h4>
                    <div className="space-y-3">
                      {education.map((edu) => (
                        <div key={edu.id} className="text-xs space-y-0.5">
                          <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                            {edu.institution} <span className="font-mono-tabular exec-gold-text">({edu.period})</span>
                          </p>
                          <p className="text-[#4A4E5D] dark:text-[#C5C0B6]">{edu.degree}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text mb-2.5">
                      Core Competencies &amp; Languages
                    </h4>
                    <p className="text-xs text-[#363A47] dark:text-[#D5D1C8] leading-relaxed mb-2">
                      {skills.map((s) => s.name).join(' · ')}
                    </p>
                    <p className="text-xs text-[#646978] dark:text-[#A4A8B4]">
                      Languages: Hindi · English
                    </p>
                  </div>
                </div>

                {leadership.length > 0 && (
                  <div>
                    <h4 className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text mb-2.5">
                      Leadership &amp; Verified Distinctions
                    </h4>
                    <div className="space-y-2.5">
                      {leadership.map((l) => (
                        <div key={l.id} className="text-xs">
                          <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                            {l.title} <span className="font-normal text-[#646978] dark:text-[#A4A8B4]">— {l.context}</span>
                          </p>
                          <p className="text-[#4A4E5D] dark:text-[#C5C0B6] mt-0.5">{l.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {journey.filter((j) => j.category === 'Courses & Learning').length > 0 && (
                  <div>
                    <h4 className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text mb-2">
                      Completed Coursework
                    </h4>
                    <ul className="space-y-1 text-xs text-[#363A47] dark:text-[#D5D1C8]">
                      {journey
                        .filter((j) => j.category === 'Courses & Learning')
                        .map((j) => (
                          <li key={j.id}>
                            · {j.title} ({j.period})
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Footer Bar */}
            <div className="px-5 py-3.5 border-t border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#646978] dark:text-[#A4A8B4] no-print">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 exec-gold-text shrink-0" />
                <span>{t.resume.fallbackBlocked}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <a
                  href={resumeHref}
                  download={contact.resumeDownloadName || 'Ankur_Mishra_Resume.pdf'}
                  onClick={() => onTrackCvEvent?.('cv_download')}
                  className="font-semibold exec-gold-text hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF</span>
                </a>
                <a
                  href={flipLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackCvEvent?.('cv_open')}
                  className="font-semibold exec-gold-text hover:underline inline-flex items-center gap-1"
                >
                  <span>Open FlipLink CV</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
