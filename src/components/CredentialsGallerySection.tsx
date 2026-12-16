import { Award, BookOpen, ExternalLink, Eye, FileText, GraduationCap, ShieldCheck, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { CertificationItem, JourneyItem } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { RevealSection } from './RevealSection.tsx';

interface CredentialsGallerySectionProps {
  certifications: CertificationItem[];
  journey?: JourneyItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

type GalleryFilter = 'All' | 'Uploaded Credentials' | 'Coursework Records';

export function CredentialsGallerySection({
  certifications,
  journey = [],
  kicker = '06B — Credentials & Coursework',
  title = 'Certificates & Verified Coursework Gallery',
  subtitle = 'Documented coursework completions and uploaded credentials — displayed strictly from authentic records without fabricated certificate numbers.',
}: CredentialsGallerySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<GalleryFilter>('All');
  const [lightboxItem, setLightboxItem] = useState<CertificationItem | null>(null);

  const certs = Array.isArray(certifications) ? certifications : [];
  const courseworkItems = (Array.isArray(journey) ? journey : []).filter(
    (j) =>
      j.category === 'Courses & Learning' ||
      j.category === 'Credentials & Skills' ||
      j.organization.toLowerCase().includes('harvard')
  );

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const showCerts = filter === 'All' || filter === 'Uploaded Credentials';
  const showCoursework = filter === 'All' || filter === 'Coursework Records';

  return (
    <section
      id="certifications"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-2 text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>

            <span className="font-mono-tabular text-xs text-[#646978] dark:text-[#A4A8B4] shrink-0">
              {certs.length} Documents · {courseworkItems.length} Coursework Records
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter credentials and coursework"
            className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#E2DACB] dark:border-[#242833]"
          >
            {(['All', 'Uploaded Credentials', 'Coursework Records'] as GalleryFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filter === tab}
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab
                    ? 'cms-accent-bg'
                    : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#545968] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-8">
            {showCerts && certs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {certs.map((cert, idx) => {
                  const safeFileUrl = sanitizeUrl(cert.fileUrl, '');
                  const isImage =
                    Boolean(safeFileUrl) &&
                    ((cert.fileMimeType || '').startsWith('image/') ||
                      /\.(png|jpg|jpeg|webp)$/i.test(cert.fileName || safeFileUrl));
                  const isPdf =
                    Boolean(safeFileUrl) &&
                    ((cert.fileMimeType || '').includes('pdf') ||
                      /\.pdf$/i.test(cert.fileName || safeFileUrl));
                  const safeVerifyUrl = sanitizeUrl(cert.verificationInfo || '', '');

                  return (
                    <motion.article
                      key={cert.id}
                      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.32, delay: idx * 0.05 }}
                      className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass overflow-hidden flex flex-col justify-between hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors"
                    >
                      <div>
                        {isImage ? (
                          <button
                            type="button"
                            onClick={() => setLightboxItem(cert)}
                            className="w-full aspect-[4/3] border-b border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] overflow-hidden cursor-pointer block"
                          >
                            <img
                              src={safeFileUrl}
                              alt={`${cert.title} — ${cert.issuer}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                            />
                          </button>
                        ) : (
                          <div className="w-full aspect-[16/9] border-b border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#0B0D12] flex flex-col items-center justify-center p-6 text-center">
                            <FileText className="w-8 h-8 exec-gold-text mb-2" aria-hidden="true" />
                            <p className="text-xs font-mono-tabular text-[#646978] dark:text-[#A4A8B4] truncate max-w-full">
                              {cert.fileName || (isPdf ? 'PDF Credential Document' : 'Documented Credential')}
                            </p>
                          </div>
                        )}

                        <div className="p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                            <span className="font-mono-tabular exec-gold-text">
                              {cert.credentialType || 'Certificate'}
                            </span>
                            {cert.date && (
                              <span className="font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                                {cert.date}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug mb-1.5">
                            {cert.title}
                          </h3>
                          <p className="text-xs text-[#545968] dark:text-[#B4BAC5]">{cert.issuer}</p>
                        </div>
                      </div>

                      <div className="px-6 pb-5 pt-3 border-t border-[#E2DACB]/80 dark:border-[#242833] flex flex-wrap items-center justify-between gap-3 text-xs">
                        {isImage ? (
                          <button
                            type="button"
                            onClick={() => setLightboxItem(cert)}
                            className="inline-flex items-center gap-1.5 font-semibold exec-gold-text hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Inspect Document</span>
                          </button>
                        ) : safeFileUrl ? (
                          <a
                            href={safeFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold exec-gold-text hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open File</span>
                          </a>
                        ) : (
                          <span className="text-[#646978] dark:text-[#8E93A1]">Recorded credential</span>
                        )}

                        {safeVerifyUrl && (
                          <a
                            href={safeVerifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#545968] dark:text-[#A4A8B4] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                          >
                            <span>Issuer Link</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}

            {showCoursework && courseworkItems.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text">
                    Structured Executive Coursework Records
                  </p>
                  <span className="text-[11px] font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                    {courseworkItems.length} Recorded Modules
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {courseworkItems.map((course, idx) => (
                    <motion.article
                      key={course.id}
                      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.32, delay: idx * 0.05 }}
                      className="cms-card p-6 border border-[#E2DACB] dark:border-[#242833] exec-glass flex items-start gap-4 hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl border border-[#C9A96E]/55 bg-[#F1ECE2] dark:bg-[#07080A] exec-gold-text flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                          <span className="font-mono-tabular exec-gold-text">{course.period}</span>
                          <span className="text-[#646978] dark:text-[#A4A8B4]">
                            {course.organization}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug mb-1.5">
                          {course.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                          {course.description}
                        </p>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            )}

            {showCerts && certs.length === 0 && (
              <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/70 dark:bg-[#111318] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg border border-[#C9A96E]/45 bg-[#FAF8F3] dark:bg-[#07080A] exec-gold-text flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                      Authentic Credentials Policy — Uploaded Files Appear Here
                    </p>
                    <p className="text-xs text-[#646978] dark:text-[#A4A8B4] mt-0.5 leading-relaxed">
                      Only verified credential PDFs or scanned certificates uploaded directly via the owner Admin Dashboard are displayed here. No synthetic certificate badges or fabricated verification IDs are generated.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular exec-gold-text shrink-0">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{courseworkItems.length} Coursework Modules Recorded</span>
                </span>
              </div>
            )}

            {filter === 'Coursework Records' && courseworkItems.length === 0 && (
              <div className="cms-card p-8 border border-[#E2DACB] dark:border-[#242833] exec-glass text-center text-sm text-[#646978] dark:text-[#A4A8B4]">
                <BookOpen className="w-5 h-5 exec-gold-text mx-auto mb-2" aria-hidden="true" />
                No coursework records recorded yet.
              </div>
            )}
          </div>
        </RevealSection>
      </div>

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/85 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-4xl w-full rounded-2xl border border-[#242833] bg-[#0B0C10] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#242833] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono-tabular text-[#C9A96E]">{lightboxItem.issuer}</p>
                <p className="font-display text-lg text-[#FAF8F3]">{lightboxItem.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close credential preview"
                className="w-9 h-9 rounded-lg border border-[#242833] text-[#FAF8F3] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto bg-black flex items-center justify-center p-4">
              <img
                src={sanitizeUrl(lightboxItem.fileUrl, '')}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
