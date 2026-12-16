import { ArrowRight, Calendar } from 'lucide-react';
import { useLanguage } from '../i18n/translations.ts';

interface ServicesSectionProps {
  kicker?: string;
  title?: string;
  subtitle?: string;
  servicesComingSoon: boolean;
  services: {
    id: string;
    title: string;
    subtitle: string;
    description: string;
    duration: string;
    price?: string;
    deliverables?: string[];
    ctaLabel?: string;
    published: boolean;
  }[];
}

export function ServicesSection({
  kicker,
  title,
  subtitle,
  servicesComingSoon,
  services,
}: ServicesSectionProps) {
  const { t } = useLanguage();
  const publishedServices = (services || []).filter((s) => s.published);

  const effectiveKicker =
    !kicker || kicker === '04. Internship & Availability' || kicker === '04. Professional Services'
      ? t.internship.kicker
      : kicker;

  const effectiveTitle =
    !title || title === 'Soon available for internship' || title === 'Management Advisory & Strategic Support'
      ? t.internship.title
      : title;

  const effectiveSubtitle =
    !subtitle ||
    subtitle === 'Actively open to internship opportunities, analytical research, and collaborative projects.' ||
    subtitle === 'Structured capabilities across business analysis, presentation design, and execution.'
      ? t.internship.subtitle
      : subtitle;

  // Hide legacy service cards unless owner explicitly publishes custom cards AND disables coming soon
  const showCustomCards = !servicesComingSoon && publishedServices.length > 0;

  return (
    <section
      id="services"
      className="cms-section-pad border-b border-slate-200 dark:border-[#16213B] cms-bg-alt"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            {effectiveKicker && (
              <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                {effectiveKicker}
              </p>
            )}
            <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-[#0B1221] dark:text-white text-balance">
              {effectiveTitle}
            </h2>
          </div>
          {effectiveSubtitle && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md">
              {effectiveSubtitle}
            </p>
          )}
        </div>

        {!showCustomCards ? (
          <div className="cms-card border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] px-6 py-11 sm:px-10 text-center">
            <div className="max-w-xl mx-auto space-y-3">
              <p className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-[#1D4ED8] dark:text-[#60A5FA]">
                {t.internship.badgeLabel}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-normal text-[#0B1221] dark:text-white text-balance">
                {t.internship.headline}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.internship.description}
              </p>
              <div className="pt-3">
                <a
                  href="#book-meeting"
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-full cms-accent-bg hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.internship.ctaButton}</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publishedServices.map((srv, idx) => (
              <article
                key={srv.id}
                className="cms-card p-6 sm:p-7 border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-3">
                    <span className="font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
                      {String(idx + 1).padStart(2, '0')} · {srv.subtitle}
                    </span>
                    {srv.price && (
                      <span className="font-mono-tabular font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        {srv.price}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-normal text-[#0B1221] dark:text-white mb-2.5">
                    {srv.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                    {srv.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-[#1B2845]">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {srv.duration}
                  </span>

                  <a
                    href="#book-meeting"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full cms-accent-bg hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <span>{srv.ctaLabel || t.internship.ctaButton}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
