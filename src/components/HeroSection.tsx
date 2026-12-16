import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ExternalLink,
  Github,
  Instagram,
  Mail,
  Moon,
  Sun,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type MouseEvent } from 'react';
import {
  DEFAULT_HERO_CONTENT,
  OFFICIAL_CV_FLIPLINK_URL,
  PORTFOLIO_INTERESTS,
} from '../data/defaultPortfolio.ts';
import { useLanguage } from '../i18n/translations.ts';
import type { ContactInfo, HeroCustomText, ProfileInfo } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';

interface HeroSectionProps {
  profile: ProfileInfo;
  contact: ContactInfo;
  heroContent?: HeroCustomText;
  heroLayout?: 'split' | 'centered';
  isDark: boolean;
  onToggleTheme: () => void;
  onTrackCvEvent?: (type: 'cv_open') => void;
  onEnterRecruiterMode?: () => void;
}

export function HeroSection({
  profile,
  contact,
  heroContent,
  heroLayout = 'split',
  isDark,
  onToggleTheme,
  onTrackCvEvent,
  onEnterRecruiterMode,
}: HeroSectionProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const prefersReducedMotion = useReducedMotion();
  const { t } = useLanguage();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hc = {
    ...DEFAULT_HERO_CONTENT,
    ...(heroContent || {}),
    summaryCards:
      Array.isArray(heroContent?.summaryCards) && heroContent.summaryCards.length > 0
        ? heroContent.summaryCards
        : DEFAULT_HERO_CONTENT.summaryCards,
  };

  const hour = now.getHours();
  const greeting =
    hour >= 5 && hour < 12
      ? t.hero.goodMorning
      : hour >= 12 && hour < 17
        ? t.hero.goodAfternoon
        : t.hero.goodEvening;
  const formattedDate = now.toLocaleDateString(t.localeTag, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString(t.localeTag, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const safePhotoUrl = sanitizeUrl(profile.photoUrl, '');
  const hasPhoto = Boolean(safePhotoUrl);
  const highlights = Array.isArray(profile.highlights) ? profile.highlights : [];
  const isCentered = heroLayout === 'centered';
  const linkedinHref = sanitizeUrl(contact.linkedinUrl);
  const githubHref = sanitizeUrl(contact.githubUrl || '', '');
  const instagramHref = sanitizeUrl(contact.instagramUrl || '', '');
  const flipLinkHref = sanitizeUrl(contact.cvFlipLinkUrl, OFFICIAL_CV_FLIPLINK_URL);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const handleCardMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: Number((-y * 5).toFixed(2)), ry: Number((x * 5).toFixed(2)) });
  };

  const trackCvAction = (type: 'cv_open') => {
    onTrackCvEvent?.(type);
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex flex-col justify-between pt-6 pb-14 sm:pt-8 sm:pb-20 border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary"
    >
      {/* Subtle Luxury Atmospheric Vignette */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { opacity: [0.38, 0.62, 0.38], scale: [1, 1.035, 1] }
        }
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 w-[64rem] h-[26rem] rounded-full bg-gradient-to-r from-[#9A7B3E]/12 via-[#C9A96E]/18 to-[#9A7B3E]/12 dark:from-[#C9A96E]/14 dark:via-[#E5C98E]/10 dark:to-[#242833]/35 blur-3xl"
      />

      <div className="relative cms-container mx-auto px-5 sm:px-8 w-full my-auto">
        {/* Hero Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-10 sm:mb-12 border-b border-[#E2DACB] dark:border-[#242833]">
          {profile.showGreetingClock ? (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#545968] dark:text-[#A4A8B4]"
              aria-live="polite"
            >
              <span className="font-semibold exec-gold-text">{greeting}</span>
              <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#3A4050]">
                ·
              </span>
              <span>{formattedDate}</span>
              <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#3A4050]">
                ·
              </span>
              <span className="font-mono-tabular text-[#0D0F14] dark:text-[#FAF8F3]">
                {formattedTime}
              </span>
            </div>
          ) : (
            <div className="text-xs sm:text-[13px] text-[#545968] dark:text-[#A4A8B4]">
              {profile.institution}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {profile.availabilityStatus && (
              <span className="text-xs font-medium exec-gold-text">
                {profile.availabilityStatus}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#C9A96E]" aria-hidden="true" />
                  <span>{t.hero.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#9A7B3E]" aria-hidden="true" />
                  <span>{t.hero.darkMode}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Cinematic Hero Main Content */}
        <div
          className={
            isCentered
              ? 'flex flex-col items-center text-center gap-10 max-w-4xl mx-auto'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch'
          }
        >
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className={
              isCentered
                ? 'flex flex-col items-center py-1'
                : 'lg:col-span-7 flex flex-col justify-between py-1'
            }
          >
            <div>
              <p className="text-xs sm:text-[13px] font-mono-tabular uppercase tracking-[0.2em] exec-gold-text mb-4">
                01 — Personal Brand · {profile.institution}
              </p>

              <h1
                className="font-display font-semibold tracking-[0.06em] uppercase text-[#0D0F14] dark:text-[#FAF8F3] leading-[0.98] mb-4 text-balance"
                style={{ fontSize: 'clamp(2.9rem, 6vw, 5.1rem)' }}
              >
                {profile.fullName}
              </h1>

              <motion.p
                initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="font-editorial italic text-2xl sm:text-[1.85rem] font-medium exec-gold-text leading-snug mb-6 max-w-2xl"
              >
                {profile.headline}
              </motion.p>

              <p className="text-[15px] sm:text-base text-[#4A4E5D] dark:text-[#C5C0B6] leading-[1.85] max-w-2xl mb-7">
                {profile.introduction}
              </p>

              {/* Verified Core Interests Line (zero-pill unboxed typography) */}
              <div className="mb-8 max-w-2xl">
                <p className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] exec-gold-text mb-2">
                  {t.hero.interestsHeading}
                </p>
                <p className="text-xs sm:text-[13px] text-[#545968] dark:text-[#A4A8B4] leading-relaxed">
                  {PORTFOLIO_INTERESTS.slice(0, 6).join('  ·  ')}
                </p>
              </div>
            </div>

            {/* Required Hero CTAs: About Me, Official FlipLink CV, Recruiter Mode, Contact Me & Socials */}
            <div
              className={`flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 ${
                isCentered ? 'justify-center' : ''
              }`}
            >
              <a
                href="#about"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg cms-accent-bg hover:opacity-92 transition-opacity duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
              >
                <span>About Me</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href={flipLinkHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackCvAction('cv_open')}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border border-[#C9A96E]/65 bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
              >
                <BookOpen className="w-4 h-4 exec-gold-text" aria-hidden="true" />
                <span>{t.hero.viewCv}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
              </a>

              {onEnterRecruiterMode && (
                <button
                  type="button"
                  onClick={onEnterRecruiterMode}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2]/70 dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
                >
                  <Briefcase className="w-4 h-4 exec-gold-text" aria-hidden="true" />
                  <span>{t.hero.recruiterMode}</span>
                </button>
              )}

              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#0D0F14] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
              >
                <Mail className="w-4 h-4 exec-gold-text" aria-hidden="true" />
                <span>Contact Me</span>
              </a>

              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn Profile"
                className="inline-flex items-center gap-1.5 px-3.5 py-3 text-sm font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#0D0F14] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
              >
                <span>{t.hero.linkedinProfile}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub Profile"
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 text-sm font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#0D0F14] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Github className="w-4 h-4 exec-gold-text" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}

              {instagramHref && (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Profile"
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 text-sm font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#0D0F14] dark:text-[#EAE5DC] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Instagram className="w-4 h-4 exec-gold-text" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          </motion.div>

          {/* Right Column: Editorial Portrait / Executive Dossier Card */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            onMouseMove={handleCardMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={
              prefersReducedMotion
                ? undefined
                : {
                    transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transition: 'transform 180ms ease-out',
                  }
            }
            className={isCentered ? 'w-full max-w-2xl text-left' : 'lg:col-span-5'}
          >
            {hasPhoto ? (
              <div className="cms-card relative w-full aspect-[3/4] lg:aspect-auto lg:h-full min-h-[380px] overflow-hidden border border-[#E2DACB] dark:border-[#242833] exec-glass">
                <img
                  src={safePhotoUrl}
                  alt={`${profile.fullName} — ${profile.institution}`}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                {profile.photoCaption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07080A]/95 via-[#07080A]/55 to-transparent p-5 sm:p-6">
                    <p className="text-xs font-medium text-[#FAF8F3] tracking-wide">
                      {profile.photoCaption}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="cms-card h-full border border-[#E2DACB] dark:border-[#242833] exec-glass p-7 sm:p-8 flex flex-col justify-between shadow-xl shadow-black/5 dark:shadow-black/45">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E2DACB] dark:border-[#242833]">
                    <div className="w-16 h-16 rounded-xl border border-[#C9A96E]/60 bg-[#9A7B3E]/10 dark:bg-[#191C24] flex items-center justify-center font-editorial text-2xl font-semibold exec-gold-text">
                      {(profile.fullName || 'AM')
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                        {hc.dossierTitle === DEFAULT_HERO_CONTENT.dossierTitle
                          ? t.hero.dossierTitle
                          : hc.dossierTitle}
                      </p>
                      <p className="text-sm font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        {contact.location}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text mb-3.5">
                    {hc.highlightsHeading === DEFAULT_HERO_CONTENT.highlightsHeading
                      ? t.hero.highlightsHeading
                      : hc.highlightsHeading}
                  </p>
                  <ul className="space-y-3 text-sm text-[#2B303D] dark:text-[#D5D1C8] leading-relaxed">
                    {highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono-tabular text-xs exec-gold-text mt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-5 border-t border-[#E2DACB] dark:border-[#242833] flex items-center justify-between gap-4 text-xs">
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold exec-gold-text hover:underline inline-flex items-center gap-1"
                  >
                    <span>LinkedIn</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <span className="font-mono-tabular text-[#646978] dark:text-[#8E93A1]">
                    IIM Udaipur · Hindi &amp; English
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Full-Width 4-Column Executive Summary Strip */}
        <div className="mt-12 sm:mt-14 pt-8 border-t border-[#E2DACB] dark:border-[#242833] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {hc.summaryCards.map((card) => (
            <div key={card.id}>
              <p className="text-xs font-mono-tabular exec-gold-text mb-1">
                {card.kicker}
              </p>
              <p className="text-sm font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{card.title}</p>
              <p className="text-xs text-[#646978] dark:text-[#8E93A1] mt-0.5">{card.subtitle}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
