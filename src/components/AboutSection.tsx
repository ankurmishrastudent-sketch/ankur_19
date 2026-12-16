import { useLanguage } from '../i18n/translations.ts';
import type { AboutInfo } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface AboutSectionProps {
  about: AboutInfo;
  kicker?: string;
  titleOverride?: string;
}

export function AboutSection({ about, kicker = '02 — About & Philosophy', titleOverride }: AboutSectionProps) {
  const { t } = useLanguage();
  const strengths = Array.isArray(about.strengths) ? about.strengths : [];
  const expertiseAreas = Array.isArray(about.expertiseAreas) ? about.expertiseAreas : [];
  const values = Array.isArray(about.values) ? about.values : [];
  const headingText = about.heading?.trim() || titleOverride || '';

  return (
    <section
      id="about"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-alt scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            {/* Left Column: Executive Quote, Philosophy & Core Values */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                {kicker && (
                  <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                    {kicker}
                  </p>
                )}
                <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] leading-tight text-balance">
                  {headingText}
                </h2>
              </div>

              <div className="cms-card p-6 sm:p-7 exec-glass border border-[#E2DACB] dark:border-[#242833]">
                <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-2">
                  {t.about.approach}
                </p>
                <blockquote className="font-editorial italic text-lg sm:text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-relaxed">
                  &ldquo;{about.leadQuote}&rdquo;
                </blockquote>
              </div>

              {about.philosophy && (
                <div className="cms-card p-5 border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#0B0C0F]">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-1.5">
                    Personal Philosophy
                  </p>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {about.philosophy}
                  </p>
                </div>
              )}

              {about.careerInterests && (
                <div className="cms-card p-5 border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#0B0C0F]">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-1.5">
                    {t.about.careerInterests}
                  </p>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {about.careerInterests}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column: Narrative, Vision & Mission, Strengths, Pillars */}
            <div className="lg:col-span-7">
              <div className="space-y-5 text-[15px] sm:text-base text-[#363A47] dark:text-[#D5D1C8] leading-[1.85]">
                {about.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {(about.vision || about.mission) && (
                <div className="mt-8 pt-7 border-t border-[#E2DACB] dark:border-[#242833] grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {about.vision && (
                    <div className="cms-card p-5 border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#0B0C0F]">
                      <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-2">
                        Personal Vision
                      </p>
                      <p className="text-sm text-[#363A47] dark:text-[#C5C0B6] leading-relaxed">
                        {about.vision}
                      </p>
                    </div>
                  )}
                  {about.mission && (
                    <div className="cms-card p-5 border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#0B0C0F]">
                      <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-2">
                        Personal Mission
                      </p>
                      <p className="text-sm text-[#363A47] dark:text-[#C5C0B6] leading-relaxed">
                        {about.mission}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(strengths.length > 0 || expertiseAreas.length > 0 || values.length > 0) && (
                <div className="mt-8 pt-7 border-t border-[#E2DACB] dark:border-[#242833] grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {strengths.length > 0 && (
                    <div>
                      <h3 className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-3">
                        {t.about.strengths}
                      </h3>
                      <ul className="space-y-2 text-sm text-[#363A47] dark:text-[#D5D1C8]">
                        {strengths.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="exec-gold-text mt-0.5">·</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {expertiseAreas.length > 0 && (
                    <div>
                      <h3 className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-3">
                        {t.about.expertiseAreas}
                      </h3>
                      <ul className="space-y-2 text-sm text-[#363A47] dark:text-[#D5D1C8]">
                        {expertiseAreas.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="exec-gold-text mt-0.5">·</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {values.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#E2DACB] dark:border-[#242833]">
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-2">
                    Guiding Values
                  </p>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {values.join('  ·  ')}
                  </p>
                </div>
              )}

              {/* 3 Executive Focus Pillars */}
              <div className="mt-8 pt-8 border-t border-[#E2DACB] dark:border-[#242833] grid grid-cols-1 sm:grid-cols-3 gap-6">
                {about.pillars.map((pillar, index) => (
                  <div key={pillar.id} className="space-y-2">
                    <p className="text-xs font-mono-tabular exec-gold-text">
                      0{index + 1}
                    </p>
                    <h3 className="font-display text-base font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                      {pillar.title}
                    </h3>
                    <p className="text-[13px] text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
