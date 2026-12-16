import { motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { PortfolioData } from '../types/portfolio.ts';

interface StatsStripSectionProps {
  portfolio: PortfolioData;
}

function AnimatedNumber({ target }: { target: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(target);

  useEffect(() => {
    if (prefersReducedMotion || !isInView) {
      setDisplayValue(target);
      return;
    }
    const duration = 650;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    setDisplayValue(0);
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, isInView, prefersReducedMotion]);

  return (
    <span ref={ref} className="font-mono-tabular">
      {String(displayValue).padStart(2, '0')}
    </span>
  );
}

export function StatsStripSection({ portfolio }: StatsStripSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const educationCount = (portfolio.education || []).length;
  const leadershipCount = (portfolio.leadership || []).length;
  const focusDomainsCount = 5; // HRM, Marketing & Branding, Entrepreneurship, Consulting, Management
  const publishedPostsCount = (portfolio.posts || []).filter((p) => p.published !== false).length;
  const milestoneCount =
    (portfolio.journey || []).length + (portfolio.projects || []).length + publishedPostsCount;

  const stats = [
    {
      id: 'stat-institutions',
      value: educationCount,
      label: 'Academic Institutions',
      context: 'IIM Udaipur (BBA) & PM SHRI KV IIM Lucknow',
    },
    {
      id: 'stat-disciplines',
      value: focusDomainsCount,
      label: 'Core Business Focus Areas',
      context: 'HRM · Marketing · Venture · Consulting · Management',
    },
    {
      id: 'stat-leadership',
      value: leadershipCount,
      label: 'Leadership & Debate Records',
      context: 'House Discipline Captain (2024–2026) & Debate 2nd Place',
    },
    {
      id: 'stat-milestones',
      value: milestoneCount,
      label: 'Documented Milestones & Works',
      context: 'Academic progression, coursework & published works',
    },
  ];

  return (
    <section
      aria-label="Verified Portfolio Overview Metrics"
      className="border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary py-10 sm:py-12"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.id}
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="cms-card p-5 border border-[#E2DACB] dark:border-[#242833] exec-glass"
            >
              <p className="font-display text-3xl sm:text-4xl font-semibold exec-gold-text leading-none mb-2">
                <AnimatedNumber target={stat.value} />
              </p>
              <p className="text-sm font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                {stat.label}
              </p>
              <p className="text-xs text-[#646978] dark:text-[#969BA6] mt-1 leading-relaxed">
                {stat.context}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
