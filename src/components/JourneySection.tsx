import { ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { JourneyItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface JourneySectionProps {
  journey: JourneyItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

type JourneyFilter = 'All' | JourneyItem['category'];

export function JourneySection({
  journey,
  kicker = '09 — Personal Journey Timeline',
  title = 'Milestones, Coursework & Future Ambitions',
  subtitle = 'Chronological progression across formal academics, structured coursework, and leadership.',
}: JourneySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedFilter, setSelectedFilter] = useState<JourneyFilter>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const items = Array.isArray(journey) ? journey : [];
  const availableCategories = Array.from(
    new Set(items.map((item) => item.category))
  ) as JourneyItem['category'][];

  const filterTabs: JourneyFilter[] = ['All', ...availableCategories];
  const visibleItems =
    selectedFilter === 'All'
      ? items
      : items.filter((item) => item.category === selectedFilter);

  return (
    <section
      id="journey"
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
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-md">
                {subtitle}
              </p>
            )}
          </div>

          {items.length > 0 && filterTabs.length > 2 && (
            <div
              role="tablist"
              aria-label="Filter personal journey timeline"
              className="flex flex-wrap items-center justify-between gap-3 mb-9 pb-4 border-b border-[#E2DACB] dark:border-[#242833]"
            >
              <div className="flex flex-wrap items-center gap-2">
                {filterTabs.map((tab) => {
                  const active = selectedFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedFilter(tab)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'cms-accent-bg'
                          : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#545968] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono-tabular text-xs text-[#646978] dark:text-[#A4A8B4]">
                {visibleItems.length} of {items.length} Timeline Nodes
              </span>
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass p-8 text-center">
              <p className="text-sm text-[#646978] dark:text-[#A4A8B4]">
                No milestones added for this category yet.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-9">
              {/* Vertical Executive Gold Timeline Spine */}
              <div
                aria-hidden="true"
                className="absolute left-2 sm:left-3.5 top-3 bottom-3 w-px bg-[#E2DACB] dark:bg-[#242833]"
              />

              <div className="space-y-6">
                {visibleItems.map((item, idx) => {
                  const isExpanded = expandedId === item.id;
                  return (
                    <motion.article
                      key={item.id}
                      initial={prefersReducedMotion ? undefined : { opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.32, delay: idx * 0.05 }}
                      className="relative"
                    >
                      {/* Chronological Marker Node */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 sm:-left-9 top-6 w-4 h-4 rounded-full border-2 border-[#C9A96E] bg-[#FAF8F3] dark:bg-[#07080A]"
                      />

                      <div className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
                          <span className="font-mono-tabular font-semibold exec-gold-text">
                            {String(idx + 1).padStart(2, '0')} · {item.period}
                          </span>
                          <span className="text-[#646978] dark:text-[#A4A8B4] font-medium">
                            {item.category}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-lg sm:text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug mb-1.5">
                              {item.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#646978] dark:text-[#A4A8B4]">
                              <span className="font-medium text-[#2B303D] dark:text-[#EAE5DC]">
                                {item.organization}
                              </span>
                              {item.location && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3 h-3 exec-gold-text" aria-hidden="true" />
                                    <span>{item.location}</span>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {item.description && (
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              aria-expanded={isExpanded}
                              className="inline-flex items-center gap-1 text-xs font-semibold exec-gold-text hover:underline cursor-pointer shrink-0 self-start"
                            >
                              <span>{isExpanded ? 'Hide Context' : 'Focus Details'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>

                        {item.description && (
                          <p
                            className={`text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed mt-3 ${
                              isExpanded ? '' : 'line-clamp-2 sm:line-clamp-none'
                            }`}
                          >
                            {item.description}
                          </p>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          )}
        </RevealSection>
      </div>
    </section>
  );
}
