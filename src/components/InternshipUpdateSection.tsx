import { ArrowRight, Briefcase, Building2, Calendar, MapPin } from 'lucide-react';
import { DEFAULT_INTERNSHIP_UPDATE } from '../data/defaultPortfolio.ts';
import { useLanguage } from '../i18n/translations.ts';
import type { InternshipUpdateInfo } from '../types/portfolio.ts';

interface InternshipUpdateSectionProps {
  kicker?: string;
  title?: string;
  subtitle?: string;
  internshipUpdate?: InternshipUpdateInfo;
}

export function InternshipUpdateSection({
  kicker,
  title,
  subtitle,
  internshipUpdate,
}: InternshipUpdateSectionProps) {
  const { t } = useLanguage();
  const data: InternshipUpdateInfo = {
    ...DEFAULT_INTERNSHIP_UPDATE,
    ...(internshipUpdate || {}),
    highlights: Array.isArray(internshipUpdate?.highlights)
      ? internshipUpdate.highlights
      : DEFAULT_INTERNSHIP_UPDATE.highlights,
  };

  const effectiveKicker =
    kicker === '04. Internship Experience' ? t.internshipTracker.kicker : kicker || '';
  const effectiveTitle =
    title === 'Where I Am Interning' ? t.internshipTracker.title : title || '';
  const effectiveSubtitle =
    subtitle === 'Updates on where I am doing my internship will be posted in this section.'
      ? t.internshipTracker.subtitle
      : subtitle || '';

  const isComingSoon = data.comingSoon !== false;

  const comingSoonBadge =
    data.badgeLabel === DEFAULT_INTERNSHIP_UPDATE.badgeLabel
      ? ''
      : data.badgeLabel || '';

  const comingSoonHeading =
    !data.heading ||
    data.heading === DEFAULT_INTERNSHIP_UPDATE.heading ||
    data.heading === 'Coming Soon'
      ? t.internshipTracker.headline
      : data.heading;

  const comingSoonDescription =
    !data.description || data.description === DEFAULT_INTERNSHIP_UPDATE.description
      ? t.internshipTracker.description
      : data.description;

  const highlights = (data.highlights || []).filter((item) => item && item.trim().length > 0);
  const hasSectionHeader = Boolean(effectiveKicker || effectiveTitle || effectiveSubtitle);

  return (
    <section
      id="internship"
      className="cms-section-pad border-b border-slate-200 dark:border-[#16213B] cms-bg-alt"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        {hasSectionHeader && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              {effectiveKicker && (
                <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                  {effectiveKicker}
                </p>
              )}
              {effectiveTitle && (
                <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-[#0B1221] dark:text-white text-balance">
                  {effectiveTitle}
                </h2>
              )}
            </div>
            {effectiveSubtitle && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md">
                {effectiveSubtitle}
              </p>
            )}
          </div>
        )}

        {isComingSoon ? (
          <div className="cms-card border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] px-6 py-12 sm:px-12 text-center">
            <div className="max-w-xl mx-auto flex flex-col items-center">
              <div className="w-11 h-11 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center mb-5">
                <Briefcase
                  className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]"
                  aria-hidden="true"
                />
              </div>

              {comingSoonBadge && (
                <p className="font-mono-tabular text-xs uppercase tracking-[0.22em] text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                  {comingSoonBadge}
                </p>
              )}

              <h3 className="font-display text-2xl sm:text-3xl font-normal text-[#0B1221] dark:text-white text-balance mb-3">
                {comingSoonHeading}
              </h3>

              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                {comingSoonDescription}
              </p>

              <a
                href="#contact"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                <span>{t.internshipTracker.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : (
          <article className="cms-card border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-6 sm:p-9">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#1B2845] pb-6 lg:pb-0 lg:pr-8">
                <div>
                  <p className="font-mono-tabular text-xs uppercase tracking-[0.18em] text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                    {data.badgeLabel || 'Active Internship Update'}
                  </p>
                  <h3 className="font-display text-2xl font-normal text-[#0B1221] dark:text-white leading-snug mb-2">
                    {data.organization || data.heading || effectiveTitle}
                  </h3>
                  {data.role && (
                    <p className="text-sm sm:text-base font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                      {data.role}
                    </p>
                  )}
                </div>

                <dl className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {data.organization && (
                    <div className="flex items-center gap-2.5">
                      <Building2 className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                      <span>{data.organization}</span>
                    </div>
                  )}
                  {data.period && (
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">{data.period}</span>
                    </div>
                  )}
                  {data.location && (
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                      <span>{data.location}</span>
                    </div>
                  )}
                </dl>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                <div>
                  {data.heading && data.organization && data.heading !== DEFAULT_INTERNSHIP_UPDATE.heading && (
                    <h4 className="font-display text-lg text-[#0B1221] dark:text-white mb-2">
                      {data.heading}
                    </h4>
                  )}
                  <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-[1.75] whitespace-pre-line">
                    {data.summary || data.description}
                  </p>
                </div>

                {highlights.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 dark:border-[#1B2845]">
                    <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA] mb-3">
                      Key Work &amp; Takeaways
                    </p>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono-tabular text-xs text-[#1D4ED8] dark:text-[#60A5FA] mt-0.5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
