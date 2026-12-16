import { Award, Shield, Trophy, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { LeadershipItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface AchievementsSectionProps {
  items: LeadershipItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

type AchievementCategoryFilter = 'All' | 'Public Speaking & Debate' | 'Campus Stewardship';

export function AchievementsSection({
  items,
  kicker = '06 — Interactive Achievements Wall',
  title = 'Verified Distinctions & Honours',
  subtitle = 'Explore verified debate honours and campus responsibilities — select any milestone to inspect its context.',
}: AchievementsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<AchievementCategoryFilter>('All');
  const [selectedItem, setSelectedItem] = useState<LeadershipItem | null>(null);

  const safeItems = Array.isArray(items) ? items : [];

  const filteredItems = safeItems.filter((item) => {
    if (filter === 'All') return true;
    const text = `${item.title} ${item.context} ${item.category || ''}`.toLowerCase();
    if (filter === 'Public Speaking & Debate') {
      return text.includes('debate') || text.includes('achievement') || text.includes('position');
    }
    return text.includes('captain') || text.includes('tagore') || text.includes('leadership');
  });

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  return (
    <section
      id="achievements"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-alt scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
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

            <span className="text-xs font-mono-tabular text-[#646978] dark:text-[#A4A8B4] shrink-0">
              {filteredItems.length} of {safeItems.length} Verified Records
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter interactive achievements wall"
            className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#E2DACB] dark:border-[#242833]"
          >
            {(['All', 'Public Speaking & Debate', 'Campus Stewardship'] as AchievementCategoryFilter[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab}
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab
                      ? 'cms-accent-bg'
                      : 'border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#545968] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredItems.map((item, idx) => {
              const text = `${item.title} ${item.context}`.toLowerCase();
              const Icon = text.includes('debate')
                ? Award
                : text.includes('captain')
                  ? Shield
                  : Trophy;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  initial={prefersReducedMotion ? undefined : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="cms-card text-left p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-4">
                      <span className="font-mono-tabular uppercase tracking-wider exec-gold-text">
                        {item.category || 'Verified Record'}
                      </span>
                      <span className="font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                        {item.period || 'Verified'}
                      </span>
                    </div>

                    <div className="w-10 h-10 rounded-xl border border-[#C9A96E]/55 bg-[#F1ECE2] dark:bg-[#07080A] exec-gold-text flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>

                    <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium exec-gold-text mb-2.5">{item.context}</p>
                    <p className="text-xs sm:text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <span className="font-mono-tabular text-[11px] uppercase tracking-wider exec-gold-text">
                    Inspect Milestone &rarr;
                  </span>
                </motion.button>
              );
            })}
          </div>
        </RevealSection>
      </div>

      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="achievement-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] p-6 sm:p-8 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-xs uppercase tracking-wider exec-gold-text">
                  {selectedItem.category || 'Verified Milestone'}
                  {selectedItem.period ? ` · ${selectedItem.period}` : ''}
                </p>
                <h3
                  id="achievement-modal-title"
                  className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-1"
                >
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close milestone detail"
                className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#454A56] dark:text-[#B4BAC5] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-medium exec-gold-text">{selectedItem.context}</p>
            <p className="text-sm text-[#363A47] dark:text-[#C5C0B6] leading-relaxed">
              {selectedItem.description}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
