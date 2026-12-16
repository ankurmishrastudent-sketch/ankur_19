import { useEffect, useState } from 'react';

interface SectionEntry {
  num: string;
  id: string;
  label: string;
}

const SECTIONS: SectionEntry[] = [
  { num: '01', id: 'top', label: 'Hero' },
  { num: '02', id: 'about', label: 'About' },
  { num: '03', id: 'interests', label: 'Focus' },
  { num: '04', id: 'projects', label: 'Projects' },
  { num: '05', id: 'leadership', label: 'Leadership' },
  { num: '06', id: 'achievements', label: 'Recognition' },
  { num: '06B', id: 'certifications', label: 'Credentials' },
  { num: '07', id: 'skills', label: 'Skills' },
  { num: '08', id: 'resume', label: 'Resume' },
  { num: '09', id: 'posts', label: 'Posts' },
  { num: '10', id: 'blog', label: 'Insights' },
  { num: '10B', id: 'journey', label: 'Journey' },
  { num: '11', id: 'media-kit', label: 'Media Kit' },
  { num: '12', id: 'contact', label: 'Connect' },
];

export function FloatingSectionNav() {
  const [activeId, setActiveId] = useState<string>('top');
  const [presentIds, setPresentIds] = useState<Set<string>>(() => new Set(SECTIONS.map((s) => s.id)));

  useEffect(() => {
    const visibleRatios = new Map<string, number>();
    const existing = new Set<string>();
    for (const item of SECTIONS) {
      if (document.getElementById(item.id)) {
        existing.add(item.id);
      }
    }
    setPresentIds(existing);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        if (window.scrollY < 100) {
          setActiveId('top');
          return;
        }
        let bestId = '';
        let bestRatio = 0;
        for (const item of SECTIONS) {
          const r = visibleRatios.get(item.id) || 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = item.id;
          }
        }
        if (bestId) setActiveId(bestId);
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.15, 0.4, 0.7] }
    );

    for (const item of SECTIONS) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    const onTop = () => {
      if (window.scrollY < 100) setActiveId('top');
    };
    window.addEventListener('scroll', onTop, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onTop);
    };
  }, []);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveId(id);
    }
  };

  const renderedSections = SECTIONS.filter((sec) => presentIds.has(sec.id));

  return (
    <nav
      aria-label="Section index quick navigation"
      className="no-print fixed right-4 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col gap-1 p-2 rounded-2xl border border-[#E2DACB]/90 dark:border-[#242833] bg-[#FAF8F3]/90 dark:bg-[#07080A]/90 backdrop-blur-md shadow-xl"
    >
      {renderedSections.map((sec) => {
        const active = activeId === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => handleJump(sec.id)}
            aria-label={`Jump to ${sec.num} ${sec.label}`}
            aria-current={active ? 'location' : undefined}
            className={`group flex items-center gap-2 px-2 py-1 rounded-lg text-[11px] font-mono-tabular transition-colors cursor-pointer ${
              active
                ? 'bg-[#C9A96E] text-[#07080A] font-semibold'
                : 'text-[#646978] dark:text-[#8E93A1] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] hover:bg-[#F1ECE2] dark:hover:bg-[#111318]'
            }`}
          >
            <span className={active ? 'text-[#07080A]' : 'opacity-80'}>{sec.num}</span>
            <span className="hidden 2xl:inline font-sans font-medium">{sec.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
