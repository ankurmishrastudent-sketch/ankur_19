import { ArrowRight, Briefcase, Compass, Lightbulb, TrendingUp, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { RevealSection } from './RevealSection.tsx';

interface BusinessInterestsSectionProps {
  kicker?: string;
  title?: string;
  subtitle?: string;
}

interface InterestDomain {
  id: string;
  index: string;
  title: string;
  tagline: string;
  summary: string;
  focusAreas: string[];
}

const BUSINESS_DOMAINS: InterestDomain[] = [
  {
    id: 'hrm',
    index: '03.1',
    title: 'Human Resource Management',
    tagline: 'Organizational Culture & Talent Alignment',
    summary:
      'Studying how teams align around shared accountability, motivation, structured feedback, and constructive leadership.',
    focusAreas: ['People Operations', 'Team Motivation', 'Organizational Discipline'],
  },
  {
    id: 'marketing',
    index: '03.2',
    title: 'Marketing & Branding',
    tagline: 'Positioning, Storytelling & Value Creation',
    summary:
      'Exploring how clear brand narratives, audience insight, and differentiated positioning shape lasting customer trust.',
    focusAreas: ['Brand Positioning', 'Consumer Understanding', 'Communication Strategy'],
  },
  {
    id: 'entrepreneurship',
    index: '03.3',
    title: 'Entrepreneurship',
    tagline: 'Opportunity Discovery & Venture Mindset',
    summary:
      'Developing structured thinking around identifying real-world gaps, testing ideas responsibly, and building resilient ventures.',
    focusAreas: ['Venture Thinking', 'Value Discovery', 'Execution Discipline'],
  },
  {
    id: 'consulting',
    index: '03.4',
    title: 'Consulting',
    tagline: 'Structured Problem Solving & Strategy',
    summary:
      'Breaking complex business questions into clear hypotheses, structured analyses, and practical decision frameworks.',
    focusAreas: ['Case Structuring', 'Analytical Reasoning', 'Decision Clarity'],
  },
  {
    id: 'management',
    index: '03.5',
    title: 'Management',
    tagline: 'Cross-Functional Coordination & Impact',
    summary:
      'Understanding how planning, coordination, and accountable execution bring strategy and people together.',
    focusAreas: ['Planning & Coordination', 'Resource Stewardship', 'Team Execution'],
  },
];

function getDomainIcon(id: string) {
  switch (id) {
    case 'hrm':
      return Users;
    case 'marketing':
      return TrendingUp;
    case 'entrepreneurship':
      return Lightbulb;
    case 'consulting':
      return Compass;
    default:
      return Briefcase;
  }
}

export function BusinessInterestsSection({
  kicker = '03 — Strategic Interests',
  title = 'Five Core Business & Management Disciplines',
  subtitle = 'Building analytical and leadership fluency in HRM, Marketing & Branding, Entrepreneurship, Consulting, and Management at IIM Udaipur.',
}: BusinessInterestsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>('entrepreneurship');

  const activeDomain =
    BUSINESS_DOMAINS.find((d) => d.id === activeId) || BUSINESS_DOMAINS[0];

  return (
    <section
      id="interests"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div className="max-w-3xl">
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-4xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] leading-tight text-balance">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-md leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col">
              <div className="cms-card h-full p-7 sm:p-8 border border-[#E2DACB] dark:border-[#242833] exec-glass flex flex-col justify-between gap-6">
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] exec-gold-text mb-3">
                    Featured Focus · {activeDomain.index}
                  </p>
                  <h3 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-2">
                    {activeDomain.title}
                  </h3>
                  <p className="font-editorial italic text-lg exec-gold-text mb-4">
                    {activeDomain.tagline}
                  </p>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed mb-6">
                    {activeDomain.summary}
                  </p>

                  <div className="pt-5 border-t border-[#E2DACB] dark:border-[#242833]">
                    <p className="text-[11px] font-mono-tabular uppercase tracking-wider exec-gold-text mb-2">
                      Core Lenses
                    </p>
                    <p className="text-xs text-[#2B303D] dark:text-[#D5D1C8] font-medium">
                      {activeDomain.focusAreas.join('  ·  ')}
                    </p>
                  </div>
                </div>

                <div className="pt-5 border-t border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="#projects"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold exec-gold-text hover:underline"
                  >
                    <span>Explore Selected Projects</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href="#contact"
                    className="text-xs font-medium text-[#646978] dark:text-[#A4A8B4] hover:text-[#0D0F14] dark:hover:text-[#FAF8F3]"
                  >
                    Collaborate &rarr;
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BUSINESS_DOMAINS.map((domain, idx) => {
                const Icon = getDomainIcon(domain.id);
                const selected = domain.id === activeId;
                return (
                  <motion.button
                    key={domain.id}
                    type="button"
                    onClick={() => setActiveId(domain.id)}
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className={`cms-card text-left p-5 sm:p-6 border flex flex-col justify-between gap-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 cursor-pointer ${
                      idx === 4 ? 'sm:col-span-2' : ''
                    } ${
                      selected
                        ? 'border-[#C9A96E] bg-[#F1ECE2] dark:bg-[#161922]'
                        : 'border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] exec-gold-text flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <span className="font-mono-tabular text-xs exec-gold-text">
                        {domain.index}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base sm:text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-1">
                        {domain.title}
                      </h3>
                      <p className="text-xs text-[#646978] dark:text-[#A4A8B4] leading-relaxed">
                        {domain.tagline}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
