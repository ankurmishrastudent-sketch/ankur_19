import { Calendar, ChevronDown, Globe, Menu, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_NAVIGATION } from '../data/defaultPortfolio.ts';
import { LANGUAGE_OPTIONS, useLanguage, type SupportedLanguage } from '../i18n/translations.ts';
import type { NavigationConfig, NavMenuItem } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface NavbarProps {
  fullName: string;
  navigation?: NavigationConfig;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onNavigate?: (href: string) => void;
  onOpenSearch?: () => void;
  onOpenAdmin?: () => void;
}

const FALLBACK_ITEMS: NavMenuItem[] = DEFAULT_NAVIGATION.items;

export function Navbar({
  fullName,
  navigation,
  isDark = true,
  onToggleTheme,
  onNavigate,
  onOpenSearch,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#top');
  const langMenuRef = useRef<HTMLDivElement>(null);
  const { language, setLanguage, t, translateNavLabel } = useLanguage();

  const brandText = navigation?.brandLabel?.trim() || fullName.toUpperCase();
  const visibleItems = (navigation?.items || FALLBACK_ITEMS).filter((i) => i.visible !== false);
  const ctaVisible = navigation?.ctaVisible === true;
  const rawCtaLabel = navigation?.ctaLabel || 'Book a Meeting';
  const ctaLabel = rawCtaLabel === 'Book a Meeting' ? t.ctaBookMeeting : rawCtaLabel;
  const ctaHref = sanitizeUrl(navigation?.ctaHref, '#book-meeting');

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  useEffect(() => {
    const hashIds = visibleItems
      .map((item) => item.href)
      .filter((h) => h.startsWith('#') && h.length > 1)
      .map((h) => h.slice(1));
    if (hashIds.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const visibleRatios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        if (window.scrollY < 80) {
          setActiveHref('#top');
          return;
        }
        let bestId = '';
        let bestRatio = 0;
        for (const id of hashIds) {
          const r = visibleRatios.get(id) || 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveHref(`#${bestId}`);
        }
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0, 0.15, 0.4, 0.7],
      }
    );

    for (const id of hashIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    const onTopScroll = () => {
      if (window.scrollY < 80) setActiveHref('#top');
    };
    window.addEventListener('scroll', onTopScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onTopScroll);
    };
  }, [visibleItems]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    rawHref: string,
    openInNewTab?: boolean
  ) => {
    const href = sanitizeUrl(rawHref, '#');
    if (href.startsWith('#')) {
      setActiveHref(href);
    }
    if (
      onNavigate &&
      !openInNewTab &&
      !href.startsWith('http') &&
      !href.startsWith('mailto:') &&
      !href.startsWith('tel:')
    ) {
      e.preventDefault();
      onNavigate(href);
    }
    setMobileMenuOpen(false);
  };

  const handleSelectLanguage = (code: SupportedLanguage) => {
    setLanguage(code);
    setLangMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3]/92 dark:bg-[#07080A]/92 backdrop-blur-md transition-colors duration-200">
      <div className="cms-container mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, '#top')}
          className="font-display text-lg sm:text-xl font-semibold tracking-[0.12em] uppercase text-[#0D0F14] dark:text-[#FAF8F3] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E] rounded-sm"
        >
          <span>{brandText}</span>
        </a>

        {/* Zone 2: Clean 1-row Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-medium text-[#545968] dark:text-[#A4A8B4] min-w-0 overflow-x-auto no-scrollbar"
        >
          {visibleItems.map((item) => {
            const href = sanitizeUrl(item.href);
            const isActive = href === activeHref;
            return (
              <a
                key={item.id}
                href={href}
                aria-current={isActive ? 'location' : undefined}
                target={item.openInNewTab ? '_blank' : undefined}
                rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, href, item.openInNewTab)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-[#9A7B3E] dark:after:bg-[#C9A96E] after:transition-all after:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E] rounded-sm ${
                  isActive
                    ? 'text-[#9A7B3E] dark:text-[#C9A96E] font-semibold after:w-full'
                    : 'hover:text-[#0D0F14] dark:hover:text-[#FAF8F3] after:w-0 hover:after:w-full'
                }`}
              >
                {translateNavLabel(item.label)}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Search + Language + Admin + Mobile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#C9A96E] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>
          )}

          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={t.palette.searchLabel}
              title={`${t.palette.searchLabel} (⌘K / Ctrl+K)`}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#2B303D] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              <Search className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
              <span className="hidden md:inline font-mono-tabular text-[10px] text-[#7A7E8B] dark:text-[#8E93A1]">
                ⌘K
              </span>
            </button>
          )}

          <div className="relative hidden sm:block" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label={t.chooseLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#2B303D] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              <Globe className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
              <span>{currentLangOption.shortLabel}</span>
              <ChevronDown className="w-3 h-3 opacity-70" aria-hidden="true" />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label={t.chooseLanguage}
                className="absolute right-0 mt-2 w-40 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] shadow-xl py-1.5 z-50"
              >
                {LANGUAGE_OPTIONS.map((opt) => {
                  const selected = opt.code === language;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelectLanguage(opt.code)}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        selected
                          ? 'font-semibold text-[#9A7B3E] dark:text-[#C9A96E] bg-[#F1ECE2] dark:bg-[#1A1D24]'
                          : 'text-[#2B303D] dark:text-[#D5D1C8] hover:bg-[#F1ECE2] dark:hover:bg-[#181B22]'
                      }`}
                    >
                      <span>{opt.nativeName}</span>
                      <span className="font-mono-tabular text-[11px] opacity-75">
                        {opt.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Open Admin Dashboard"
              title="Open Admin Dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#9A7B3E]/45 dark:border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#111318] text-[#9A7B3E] dark:text-[#C9A96E] hover:bg-[#9A7B3E] hover:text-white dark:hover:bg-[#C9A96E] dark:hover:text-[#07080A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}

          <div className="hidden sm:inline-flex">
            <PWAInstallButton compact />
          </div>

          {ctaVisible && (
            <a
              href={ctaHref}
              onClick={(e) => handleLinkClick(e, ctaHref)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold tracking-wide rounded-lg cms-accent-bg hover:opacity-92 transition-opacity duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#2B303D] dark:text-[#EAE5DC] hover:bg-[#F1ECE2] dark:hover:bg-[#111318] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet / Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2DACB] dark:border-[#242833] cms-bg-primary px-5 py-4">
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {visibleItems.map((item) => {
              const href = sanitizeUrl(item.href);
              const isActive = href === activeHref;
              return (
                <a
                  key={item.id}
                  href={href}
                  aria-current={isActive ? 'location' : undefined}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={(e) => handleLinkClick(e, href, item.openInNewTab)}
                  className={`py-2.5 px-3 text-sm rounded-lg transition-colors ${
                    isActive
                      ? 'font-semibold text-[#9A7B3E] dark:text-[#C9A96E] bg-[#F1ECE2] dark:bg-[#111318]'
                      : 'font-medium text-[#2B303D] dark:text-[#D5D1C8] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] hover:bg-[#F1ECE2] dark:hover:bg-[#111318]'
                  }`}
                >
                  {translateNavLabel(item.label)}
                </a>
              );
            })}
          </nav>
          <div className="pt-3 mt-3 border-t border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#646978] dark:text-[#8E93A1] mr-1">
                {t.languageLabel}:
              </span>
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSelectLanguage(opt.code)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                    language === opt.code
                      ? 'border-[#9A7B3E] dark:border-[#C9A96E] bg-[#F1ECE2] dark:bg-[#111318] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold'
                      : 'border-[#E2DACB] dark:border-[#242833] text-[#545968] dark:text-[#A4A8B4]'
                  }`}
                >
                  {opt.nativeName}
                </button>
              ))}
            </div>
            {onOpenSearch && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSearch();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#2B303D] dark:text-[#EAE5DC] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                <span>{t.palette.searchLabel}</span>
              </button>
            )}
          </div>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#111318] text-[#9A7B3E] dark:text-[#C9A96E] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </button>
          )}
          <div className="mt-2">
            <PWAInstallButton />
          </div>
          {ctaVisible && (
            <a
              href={ctaHref}
              onClick={(e) => handleLinkClick(e, ctaHref)}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg cms-accent-bg"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </a>
          )}
        </div>
      )}
    </header>
  );
}
