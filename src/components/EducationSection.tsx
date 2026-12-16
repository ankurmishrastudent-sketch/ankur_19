import { GraduationCap, MapPin } from 'lucide-react';
import type { EducationItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface EducationSectionProps {
  education: EducationItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

export function EducationSection({
  education,
  kicker = '02. Education',
  title = 'Academic Foundation',
  subtitle = 'Building a disciplined foundation in entrepreneurship, business management, and strategic thinking at IIM Udaipur.',
}: EducationSectionProps) {
  return (
    <section
      id="education"
      className="cms-section-pad border-b border-slate-200 dark:border-[#1B2845] cms-bg-alt"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            <div className="lg:col-span-4">
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0B1220] dark:text-white text-balance">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="lg:col-span-8 space-y-6">
              {education.map((item, idx) => (
                <article
                  key={item.id}
                  className="cms-card p-6 sm:p-7 border border-slate-200 dark:border-[#243760] exec-glass hover:border-[#244B8F] dark:hover:border-[#C8A96A] transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <h3 className="font-display text-xl font-medium text-[#0B1220] dark:text-white inline-flex items-center gap-2.5">
                      <GraduationCap
                        className={`w-5 h-5 shrink-0 ${
                          idx === 0
                            ? 'text-[#244B8F] dark:text-[#C8A96A]'
                            : 'text-[#244B8F] dark:text-blue-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.institution}</span>
                    </h3>
                    <span className="font-mono-tabular text-xs font-medium exec-gold-text">
                      {item.period}
                    </span>
                  </div>

                  <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200 mb-2">
                    {item.degree}
                  </p>

                  {item.location && (
                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#244B8F] dark:text-[#C8A96A]"
                        aria-hidden="true"
                      />
                      <span>{item.location}</span>
                    </p>
                  )}

                  {item.details && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.details}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
