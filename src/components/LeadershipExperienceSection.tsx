import { Flag, Shield } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { LeadershipItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface LeadershipExperienceSectionProps {
  items: LeadershipItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

export function LeadershipExperienceSection({
  items,
  kicker = '05 — Experience & Leadership',
  title = 'House Leadership & Campus Discipline',
  subtitle = 'School House Discipline Captain (2024–2026) for Tagore House at PM SHRI Kendriya Vidyalaya, IIM Lucknow.',
}: LeadershipExperienceSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeItems = Array.isArray(items) ? items : [];

  const leadershipRoles = safeItems.filter((item) => {
    const cat = (item.category || '').toLowerCase();
    const combined = `${item.title} ${item.context}`.toLowerCase();
    return !cat.includes('achievement') && !combined.includes('debate');
  });

  const displayItems = leadershipRoles.length > 0 ? leadershipRoles : safeItems;

  return (
    <section
      id="leadership"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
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
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] leading-tight text-balance">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-3 text-sm text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                  {subtitle}
                </p>
              )}

              <div className="mt-6 pt-5 border-t border-[#E2DACB] dark:border-[#242833] space-y-2 text-xs text-[#646978] dark:text-[#A4A8B4]">
                <p className="font-mono-tabular uppercase tracking-wider exec-gold-text">
                  Verified Tenure
                </p>
                <p className="font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                  2024 – 2026 · Tagore House
                </p>
                <p>PM SHRI Kendriya Vidyalaya, IIM Lucknow</p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              {displayItems.map((item, idx) => {
                const isCaptain = item.title.toLowerCase().includes('captain');
                const Icon = isCaptain ? Shield : Flag;
                return (
                  <motion.article
                    key={item.id}
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.32, delay: idx * 0.06 }}
                    className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                      <span className="font-mono-tabular uppercase tracking-wider exec-gold-text">
                        05.{idx + 1} · {item.category || 'Leadership'}
                        {item.period ? ` · ${item.period}` : ''}
                      </span>
                      <span className="font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                        {item.context}
                      </span>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl border border-[#C9A96E]/55 bg-[#F1ECE2] dark:bg-[#07080A] exec-gold-text flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-display text-lg sm:text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug mb-2">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
