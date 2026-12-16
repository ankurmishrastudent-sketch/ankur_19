import { Briefcase, Compass, Layers, MessageSquare, Sparkles, TrendingUp, Users, Lightbulb } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { LeadershipItem, SkillItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface SkillsLeadershipSectionProps {
  skills: SkillItem[];
  leadership: LeadershipItem[];
  kicker?: string;
  title?: string;
  leadershipTitle?: string;
}

function getSkillIcon(name: string) {
  const low = name.toLowerCase();
  if (low.includes('human resource') || low.includes('leadership')) {
    return Users;
  }
  if (low.includes('marketing') || low.includes('brand')) {
    return TrendingUp;
  }
  if (low.includes('entrepreneur')) {
    return Lightbulb;
  }
  if (low.includes('consult')) {
    return Compass;
  }
  if (low.includes('communicat')) {
    return MessageSquare;
  }
  if (low.includes('problem')) {
    return Sparkles;
  }
  if (low.includes('management')) {
    return Briefcase;
  }
  return Layers;
}

export function SkillsLeadershipSection({
  skills,
  kicker = '07 — Skills & Competencies',
  title = 'Core Business & Leadership Competencies',
}: SkillsLeadershipSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [focusedSkillId, setFocusedSkillId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const distinct = Array.from(
      new Set(skills.map((s) => s.category || 'Management & Strategy'))
    );
    return ['All', ...distinct];
  }, [skills]);

  const categoryBreakdown = useMemo(() => {
    const total = Math.max(1, skills.length);
    return categories
      .filter((c) => c !== 'All')
      .map((cat) => {
        const count = skills.filter((s) => (s.category || 'Management & Strategy') === cat).length;
        return {
          category: cat,
          count,
          sharePercent: Math.round((count / total) * 100),
        };
      });
  }, [categories, skills]);

  const visibleSkills =
    selectedCategory === 'All'
      ? skills
      : skills.filter((s) => (s.category || 'Management & Strategy') === selectedCategory);

  const focusedSkill =
    visibleSkills.find((s) => s.id === focusedSkillId) || visibleSkills[0] || null;

  return (
    <section
      id="skills"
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
            <span className="text-xs font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
              {visibleSkills.length} of {skills.length} Verified Focus Areas
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Interactive Category Distribution & Focus Panel */}
            <div className="lg:col-span-4 space-y-6">
              <div className="cms-card p-6 border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-5">
                <div>
                  <p className="text-[11px] font-mono-tabular uppercase tracking-wider exec-gold-text mb-1">
                    Domain Distribution
                  </p>
                  <p className="text-xs text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                    Category-based map of Ankur&apos;s verified focus areas—click any domain to filter.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {categoryBreakdown.map((item) => {
                    const isSelected = selectedCategory === item.category;
                    return (
                      <button
                        key={item.category}
                        type="button"
                        onClick={() =>
                          setSelectedCategory(isSelected ? 'All' : item.category)
                        }
                        className="w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E] rounded-md"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span
                            className={`font-medium transition-colors ${
                              isSelected
                                ? 'exec-gold-text'
                                : 'text-[#0D0F14] dark:text-[#EAE5DC] group-hover:text-[#9A7B3E] dark:group-hover:text-[#C9A96E]'
                            }`}
                          >
                            {item.category}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#646978] dark:text-[#A4A8B4]">
                            {item.count} {item.count === 1 ? 'area' : 'areas'}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#E2DACB] dark:bg-[#1E212B] overflow-hidden">
                          <motion.div
                            initial={prefersReducedMotion ? false : { width: 0 }}
                            whileInView={{ width: `${item.sharePercent}%` }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                            className={`h-full rounded-full transition-colors ${
                              isSelected
                                ? 'bg-[#C9A96E]'
                                : 'bg-[#9A7B3E] dark:bg-[#C9A96E]/80'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {focusedSkill && (
                <div className="cms-card p-6 border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
                  <p className="text-[11px] font-mono-tabular uppercase tracking-wider exec-gold-text mb-1.5">
                    Selected Area Spotlight
                  </p>
                  <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-1">
                    {focusedSkill.name}
                  </h3>
                  <p className="text-xs exec-gold-text font-medium mb-3">
                    {focusedSkill.category}
                  </p>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {focusedSkill.focus}
                  </p>
                </div>
              )}
            </div>

            {/* Filter Tabs & Interactive Competency Cards */}
            <div className="lg:col-span-8">
              <div
                role="tablist"
                aria-label="Filter skills by category"
                className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-[#E2DACB] dark:border-[#242833]"
              >
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'cms-accent-bg'
                          : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#545968] dark:text-[#D5D1C8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleSkills.map((skill, idx) => {
                  const Icon = getSkillIcon(skill.name);
                  const isFocused = focusedSkill?.id === skill.id;
                  return (
                    <motion.button
                      key={skill.id}
                      type="button"
                      onClick={() => setFocusedSkillId(skill.id)}
                      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.32, delay: idx * 0.04 }}
                      className={`cms-card text-left p-5 border flex flex-col justify-between gap-3 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 cursor-pointer ${
                        isFocused
                          ? 'border-[#C9A96E] bg-[#F1ECE2] dark:bg-[#161922]'
                          : 'border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 w-full">
                        <div className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] flex items-center justify-center exec-gold-text shrink-0">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#646978] dark:text-[#A4A8B4]">
                          {String(idx + 1).padStart(2, '0')} · {skill.category}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-base font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-1.5">
                          {skill.name}
                        </h3>
                        <p className="text-xs text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                          {skill.focus}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
