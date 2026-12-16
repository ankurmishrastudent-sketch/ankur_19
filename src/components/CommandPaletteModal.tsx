import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  ContactRound,
  FileText,
  Globe,
  Layers,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '../i18n/translations.ts';
import type { PortfolioData } from '../types/portfolio.ts';
import { downloadOwnerVCard } from '../utils/vcard.ts';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  portfolio: PortfolioData;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateHref: (href: string) => void;
  onEnterRecruiterMode?: () => void;
}

interface SearchEntry {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  keywords: string;
  onRun: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  portfolio,
  isDark,
  onToggleTheme,
  onNavigateHref,
  onEnterRecruiterMode,
}: CommandPaletteModalProps) {
  const { language, setLanguage, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  const entries = useMemo<SearchEntry[]>(() => {
    const items: SearchEntry[] = [];
    const goTo = (href: string) => {
      onClose();
      onNavigateHref(href);
    };

    if (onEnterRecruiterMode) {
      items.push({
        id: 'act-recruiter',
        group: t.palette.actionsGroup,
        title: 'Recruiter Mode (Executive Brief)',
        subtitle: 'Single-screen scan of IIM Udaipur BBA profile, honours & CV',
        icon: <Briefcase className="w-4 h-4 exec-gold-text" />,
        keywords: 'recruiter mode hiring brief summary executive resume',
        onRun: () => {
          onClose();
          onEnterRecruiterMode();
        },
      });
    }

    items.push(
      {
        id: 'act-meeting',
        group: t.palette.actionsGroup,
        title: t.ctaBookMeeting,
        subtitle: portfolio.contact.availabilityHours || 'Monday – Saturday',
        icon: <Calendar className="w-4 h-4 exec-gold-text" />,
        keywords: 'book meeting schedule slot call contact',
        onRun: () => goTo('#book-meeting'),
      },
      {
        id: 'act-cv',
        group: t.palette.actionsGroup,
        title: 'Smart Resume Centre & FlipLink CV',
        subtitle: 'Download PDF, Print Resume, or open FlipLink CV',
        icon: <FileText className="w-4 h-4 exec-gold-text" />,
        keywords: 'resume cv fliplink pdf download print',
        onRun: () => goTo('#resume'),
      },
      {
        id: 'act-mediakit',
        group: t.palette.actionsGroup,
        title: 'Executive Media Kit & QR Code',
        subtitle: 'Approved bios, LinkedIn profile, brand palette & share card',
        icon: <Sparkles className="w-4 h-4 exec-gold-text" />,
        keywords: 'media kit bio brand linkedin qr share portrait',
        onRun: () => goTo('#media-kit'),
      },
      {
        id: 'act-admin',
        group: t.palette.actionsGroup,
        title: 'Owner Admin Dashboard',
        subtitle: 'Sign in to manage content, analytics, enquiries & reports',
        icon: <ShieldCheck className="w-4 h-4 exec-gold-text" />,
        keywords: 'admin dashboard owner login cms analytics settings',
        onRun: () => goTo('/admin'),
      },
      {
        id: 'act-vcard',
        group: t.palette.actionsGroup,
        title: t.contact.saveVcard,
        subtitle: `${portfolio.profile.fullName} · ${portfolio.contact.email}`,
        icon: <ContactRound className="w-4 h-4 exec-gold-text" />,
        keywords: 'vcard contact card phone email save download',
        onRun: () => {
          downloadOwnerVCard(portfolio.profile, portfolio.contact);
          onClose();
        },
      },
      {
        id: 'act-theme',
        group: t.palette.actionsGroup,
        title: isDark ? t.hero.lightMode : t.hero.darkMode,
        subtitle: t.palette.switchThemeSub,
        icon: isDark ? (
          <Sun className="w-4 h-4 exec-gold-text" />
        ) : (
          <Moon className="w-4 h-4 exec-gold-text" />
        ),
        keywords: 'theme dark light mode appearance',
        onRun: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-lang',
        group: t.palette.actionsGroup,
        title: language === 'en' ? 'Switch to हिन्दी (Hindi)' : 'Switch to English',
        subtitle: t.chooseLanguage,
        icon: <Globe className="w-4 h-4 exec-gold-text" />,
        keywords: 'language english hindi translate भाषा',
        onRun: () => {
          setLanguage(language === 'en' ? 'hi' : 'en');
          onClose();
        },
      }
    );

    const sectionAnchorMap: Record<string, string> = {
      about: '#about',
      interests: '#interests',
      projects: '#projects',
      leadership: '#leadership',
      achievements: '#achievements',
      certifications: '#certifications',
      skills: '#skills',
      education: '#education',
      resume: '#resume',
      internship: '#internship',
      journey: '#journey',
      posts: '#posts',
      blog: '#blog',
      'media-kit': '#media-kit',
      testimonials: '#testimonials',
      contact: '#contact',
    };

    for (const sec of portfolio.builtInSections || []) {
      if (!sec.visible) continue;
      if (sec.id === 'competitions' || sec.id === 'services' || sec.id === 'education') continue;
      const href = sectionAnchorMap[sec.id] || `#${sec.id}`;
      items.push({
        id: `sec-${sec.id}`,
        group: t.palette.sectionsGroup,
        title: sec.name || sec.title || sec.id,
        subtitle: sec.title && sec.title !== sec.name ? sec.title : sec.subtitle || href,
        icon: <Compass className="w-4 h-4 exec-gold-text" />,
        keywords: `${sec.id} ${sec.name} ${sec.title} ${sec.subtitle}`,
        onRun: () => goTo(href),
      });
    }

    for (const page of portfolio.customPages || []) {
      if (!page.published) continue;
      items.push({
        id: `page-${page.id}`,
        group: t.palette.pagesGroup,
        title: page.title,
        subtitle: `/${page.slug}`,
        icon: <Layers className="w-4 h-4 exec-gold-text" />,
        keywords: `${page.title} ${page.slug} ${page.subtitle}`,
        onRun: () => goTo(`/${page.slug}`),
      });
    }

    for (const j of portfolio.journey || []) {
      items.push({
        id: `jrn-${j.id}`,
        group: t.palette.journeyGroup,
        title: j.title,
        subtitle: `${j.organization} · ${j.period}`,
        icon: <Compass className="w-4 h-4 exec-gold-text" />,
        keywords: `${j.title} ${j.organization} ${j.category} ${j.period} journey learning`,
        onRun: () => goTo('#journey'),
      });
    }

    for (const skill of portfolio.skills || []) {
      items.push({
        id: `skill-${skill.id}`,
        group: t.palette.skillsGroup,
        title: skill.name,
        subtitle: `${skill.category} — ${skill.focus}`,
        icon: <Sparkles className="w-4 h-4 exec-gold-text" />,
        keywords: `${skill.name} ${skill.category} ${skill.focus} skill`,
        onRun: () => goTo('#skills'),
      });
    }

    for (const proj of portfolio.projects || []) {
      items.push({
        id: `proj-${proj.id}`,
        group: 'Selected Projects',
        title: proj.title,
        subtitle: `${proj.category} · ${proj.status || proj.period}`,
        icon: <Briefcase className="w-4 h-4 exec-gold-text" />,
        keywords: `${proj.title} ${proj.category} ${proj.description} ${(proj.technologies || []).join(' ')} project`,
        onRun: () => goTo(`/projects/${encodeURIComponent(proj.id)}`),
      });
    }

    for (const postItem of (portfolio.posts || []).filter((p) => p.published !== false)) {
      items.push({
        id: `post-${postItem.id}`,
        group: 'My Posts',
        title: postItem.title || postItem.content.slice(0, 64),
        subtitle: `${postItem.category} · ${postItem.publishedAt}`,
        icon: <BookOpen className="w-4 h-4 exec-gold-text" />,
        keywords: `${postItem.title || ''} ${postItem.category} ${postItem.content} post update`,
        onRun: () => goTo('#posts'),
      });
    }

    for (const post of (portfolio.blogPosts || []).filter((p) => p.published !== false)) {
      items.push({
        id: `blog-${post.id}`,
        group: t.palette.articlesGroup,
        title: post.title,
        subtitle: `${post.category} · ${post.readTime || post.publishedAt}`,
        icon: <BookOpen className="w-4 h-4 exec-gold-text" />,
        keywords: `${post.title} ${post.category} ${post.excerpt} blog insight`,
        onRun: () => goTo('#blog'),
      });
    }

    return items;
  }, [portfolio, isDark, language, t, onToggleTheme, setLanguage, onNavigateHref, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    const terms = q.split(/\s+/).filter(Boolean);
    return entries.filter((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.group} ${item.keywords}`.toLowerCase();
      return terms.every((term) => hay.includes(term));
    });
  }, [entries, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.palette.placeholder}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#0B0C0F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2DACB] dark:border-[#242833]">
          <Search className="w-4 h-4 exec-gold-text shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.palette.placeholder}
            className="w-full bg-transparent text-sm text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#8E93A1] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#646978] hover:text-[#0D0F14] dark:hover:text-[#FAF8F3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-[#646978] dark:text-[#A4A8B4]">
              {t.palette.noResults}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onRun}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#F1ECE2] dark:bg-[#161922] text-[#0D0F14] dark:text-[#FAF8F3]'
                      : 'text-[#4A4E5D] dark:text-[#C5C0B6] hover:bg-[#F1ECE2]/70 dark:hover:bg-[#111318]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium truncate">{item.title}</p>
                      <p className="text-[11px] text-[#646978] dark:text-[#A4A8B4] truncate">
                        {item.group} · {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                      selected ? 'opacity-100 exec-gold-text' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] flex items-center justify-between text-[11px] text-[#646978] dark:text-[#A4A8B4]">
          <span>{t.palette.hintNav}</span>
          <span className="font-mono-tabular">Esc</span>
        </div>
      </div>
    </div>
  );
}
