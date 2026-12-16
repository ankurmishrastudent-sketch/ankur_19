import { ArrowLeft, ArrowUp, Moon, Sun } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import {
  DEFAULT_BUILT_IN_SECTIONS,
  DEFAULT_FOOTER_CONTENT,
} from '../data/defaultPortfolio.ts';
import { getLegalPolicies, type PolicySlug } from '../data/legalPolicies.ts';
import { useLanguage } from '../i18n/translations.ts';
import type {
  BuiltInSectionId,
  BuiltInSectionSetting,
  CustomPage,
  PortfolioData,
  ProjectItem,
} from '../types/portfolio.ts';
import { getThemeCssVariables } from '../utils/portfolioNormalize.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { AboutSection } from './AboutSection.tsx';
import { AchievementsSection } from './AchievementsSection.tsx';
import { BlogSection } from './BlogSection.tsx';
import { BusinessInterestsSection } from './BusinessInterestsSection.tsx';
import { CommandPaletteModal } from './CommandPaletteModal.tsx';
import { ContactSection } from './ContactSection.tsx';
import { CredentialsGallerySection } from './CredentialsGallerySection.tsx';
import { CustomSectionRenderer } from './CustomSectionRenderer.tsx';
import { FloatingSectionNav } from './FloatingSectionNav.tsx';
import { HeroSection } from './HeroSection.tsx';
import { InternshipUpdateSection } from './InternshipUpdateSection.tsx';
import { JourneySection } from './JourneySection.tsx';
import { LeadershipExperienceSection } from './LeadershipExperienceSection.tsx';
import type { LegalDocType } from './LegalModal.tsx';
import { LegalPoliciesPage } from './LegalPoliciesPage.tsx';
import { MediaKitSection } from './MediaKitSection.tsx';
import { Navbar } from './Navbar.tsx';
import { NewsletterSection } from './NewsletterSection.tsx';
import { PostsSection } from './PostsSection.tsx';
import { ProjectDetailPage } from './ProjectDetailPage.tsx';
import { ProjectsSection } from './ProjectsSection.tsx';
import { RecruiterModeView } from './RecruiterModeView.tsx';
import { ResumeSection } from './ResumeSection.tsx';
import { SkillsLeadershipSection } from './SkillsLeadershipSection.tsx';
import { StatsStripSection } from './StatsStripSection.tsx';
import { TestimonialsSection } from './TestimonialsSection.tsx';

interface PortfolioSiteViewProps {
  portfolio: PortfolioData;
  totalVisitors?: number;
  weeklyVisitors: number;
  weekLabel: string;
  isDark: boolean;
  onToggleTheme: () => void;
  activeCustomPage?: CustomPage | null;
  activeProject?: ProjectItem | null;
  activePolicySlug?: PolicySlug | 'hub' | null;
  analyticsConsent?: 'granted' | 'denied' | null;
  onUpdateAnalyticsConsent?: (choice: 'granted' | 'denied' | null) => void;
  onNavigate?: (href: string) => void;
  onOpenAdmin?: () => void;
  onOpenLegal?: (doc: LegalDocType) => void;
  previewMode?: boolean;
}

export function PortfolioSiteView({
  portfolio,
  totalVisitors,
  weeklyVisitors,
  weekLabel,
  isDark,
  onToggleTheme,
  activeCustomPage = null,
  activeProject = null,
  activePolicySlug = null,
  analyticsConsent = null,
  onUpdateAnalyticsConsent,
  onNavigate,
  onOpenAdmin,
  onOpenLegal,
  previewMode = false,
}: PortfolioSiteViewProps) {
  const { t, translateNavLabel } = useLanguage();
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [recruiterMode, setRecruiterMode] = useState(false);

  const trackConsentEvent = (type: 'cv_open' | 'cv_download' | 'cv_preview') => {
    if (analyticsConsent !== 'granted' || previewMode) return;
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, analyticsConsent: 'granted' }),
    }).catch(() => {});
  };

  const enterRecruiterMode = () => {
    setRecruiterMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeCustomPage || activeProject || activePolicySlug) {
      setRecruiterMode(false);
    }
  }, [activeCustomPage, activeProject, activePolicySlug]);

  useEffect(() => {
    if (previewMode) return;
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      const y = window.scrollY || doc.scrollTop || 0;
      setScrollProgress(total > 0 ? Math.min(100, Math.max(0, (y / total) * 100)) : 0);
      setShowScrollTop(y > 500);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const baseName = portfolio.profile.fullName || 'Ankur Mishra';
    const subtitle =
      portfolio.profile.institution || 'BBA Student | IIM Udaipur | Aspiring Business Professional';
    const matchedPolicy = activePolicySlug
      ? getLegalPolicies(baseName, portfolio.contact.email).find((p) => p.slug === activePolicySlug)
      : null;
    const pageTitle = activePolicySlug
      ? matchedPolicy
        ? `${matchedPolicy.title} — ${baseName}`
        : `Legal & Website Policies — ${baseName}`
      : activeProject
        ? `${activeProject.title} — ${baseName}`
        : activeCustomPage
          ? `${activeCustomPage.title} — ${baseName}`
          : `${baseName} — ${subtitle}`;
    const pageDescription =
      (
        matchedPolicy?.summary ||
        activeProject?.description ||
        activeCustomPage?.metaDescription ||
        activeCustomPage?.subtitle ||
        ''
      ).trim() ||
      portfolio.profile.introduction ||
      `Portfolio of ${baseName}, ${subtitle}.`;

    document.title = pageTitle;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', pageDescription);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDescription);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDescription);

    if (typeof window !== 'undefined') {
      const canonicalHref = window.location.origin + window.location.pathname;
      let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.rel = 'canonical';
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.href = canonicalHref;
    }
  }, [
    activePolicySlug,
    activeProject,
    activeCustomPage,
    portfolio.profile.fullName,
    portfolio.profile.institution,
    portfolio.profile.introduction,
    portfolio.contact.email,
    previewMode,
  ]);

  const themeVars = getThemeCssVariables(portfolio.design) as CSSProperties;
  const design = portfolio.design;
  const footerContent = {
    ...DEFAULT_FOOTER_CONTENT,
    ...(portfolio.footerContent || {}),
  };

  const rootBg = isDark
    ? design?.bgDarkPrimary || '#07080A'
    : design?.bgLightPrimary || '#FAF8F3';

  const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
  const ownerFirstName = ownerName.split(' ')[0] || ownerName;

  const whatsappDigits = (portfolio.contact.whatsappNumber || '+919651863811').replace(/\D/g, '');
  const floatingWhatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hi ${ownerFirstName}, I visited your portfolio and would like to connect.`
  )}`;

  const effectiveTotalVisitors = Math.max(
    1,
    typeof totalVisitors === 'number' ? totalVisitors : weeklyVisitors
  );

  const candidateTimestamps = [
    portfolio.lastPublishedAt,
    portfolio.updatedAt,
    portfolio.lastSyncedAt,
    portfolio.contact?.resumeUpdatedAt,
    ...(portfolio.posts || [])
      .filter((p) => p.published !== false)
      .map((p) => p.publishedAt),
    ...(portfolio.blogPosts || [])
      .filter((b) => b.published !== false)
      .map((b) => b.publishedAt),
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => new Date(v.trim()))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => b.getTime() - a.getTime());

  const latestUpdateDate = candidateTimestamps[0] || new Date();
  const lastUpdatedLabel = `${String(latestUpdateDate.getDate()).padStart(2, '0')}.${String(
    latestUpdateDate.getMonth() + 1
  ).padStart(2, '0')}.${latestUpdateDate.getFullYear()}`;
  const flipLinkHref = sanitizeUrl(portfolio.contact.cvFlipLinkUrl, '');

  const builtIns =
    Array.isArray(portfolio.builtInSections) && portfolio.builtInSections.length > 0
      ? portfolio.builtInSections
      : DEFAULT_BUILT_IN_SECTIONS;

  const sectionById = (id: BuiltInSectionId): BuiltInSectionSetting | undefined =>
    builtIns.find((cfg) => cfg.id === id);

  const isVisible = (id: BuiltInSectionId, defaultVisible = true): boolean => {
    const cfg = sectionById(id);
    return cfg ? cfg.visible !== false : defaultVisible;
  };

  const aboutCfg = sectionById('about');
  const interestsCfg = sectionById('interests');
  const projectsCfg = sectionById('projects');
  const leadershipCfg = sectionById('leadership');
  const achievementsCfg = sectionById('achievements');
  const certificationsCfg = sectionById('certifications');
  const skillsCfg = sectionById('skills');
  const postsCfg = sectionById('posts');
  const blogCfg = sectionById('blog');
  const journeyCfg = sectionById('journey');
  const resumeCfg = sectionById('resume');
  const mediaKitCfg = sectionById('media-kit');
  const internshipCfg = sectionById('internship');
  const testimonialsCfg = sectionById('testimonials');
  const contactCfg = sectionById('contact');

  const customSections = (Array.isArray(portfolio.customSections) ? portfolio.customSections : []).filter(
    (s) => s.visible !== false
  );

  const publishedPages = (portfolio.customPages || []).filter((p) => p.published);

  if (recruiterMode && !activeCustomPage && !activeProject && !activePolicySlug) {
    return (
      <div className="portfolio-page-enter" style={{ ...themeVars, backgroundColor: rootBg }}>
        <RecruiterModeView
          portfolio={portfolio}
          onExit={() => {
            setRecruiterMode(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onTrackCvEvent={(type) => trackConsentEvent(type)}
        />
      </div>
    );
  }

  return (
    <div
      style={{ ...themeVars, backgroundColor: rootBg }}
      className="portfolio-page-enter min-h-screen text-[#0D0F14] dark:text-[#FAF8F3] transition-colors duration-200"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9A96E] focus:text-[#07080A] focus:font-semibold focus:text-xs"
      >
        Skip to main content
      </a>

      {!previewMode && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-[2px] pointer-events-none no-print"
        >
          <div
            className="h-full bg-gradient-to-r from-[#9A7B3E] via-[#C9A96E] to-[#9A7B3E] transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      )}

      <Navbar
        fullName={portfolio.profile.fullName}
        navigation={portfolio.navigation}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onNavigate={onNavigate}
        onOpenSearch={!previewMode ? () => setSearchOpen(true) : undefined}
        onOpenAdmin={!previewMode ? onOpenAdmin : undefined}
      />

      {activePolicySlug ? (
        <LegalPoliciesPage
          activeSlug={activePolicySlug}
          ownerName={ownerName}
          ownerEmail={portfolio.contact.email}
          analyticsConsent={analyticsConsent}
          onUpdateAnalyticsConsent={(choice) => onUpdateAnalyticsConsent?.(choice)}
          onSelectSlug={(slug) => {
            const href = slug === 'hub' ? '/policies' : `/${slug}`;
            if (onNavigate) onNavigate(href);
            else window.location.href = href;
          }}
          onBackHome={() => {
            if (onNavigate) onNavigate('/');
            else window.location.href = '/';
          }}
        />
      ) : activeProject ? (
        <ProjectDetailPage
          project={activeProject}
          ownerName={ownerName}
          onBack={() => {
            if (onNavigate) onNavigate('#projects');
            else window.location.href = '/#projects';
          }}
        />
      ) : activeCustomPage ? (
        <main>
          <section className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary">
            <div className="cms-container mx-auto px-5 sm:px-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <a
                  href="/"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.footer.backToHome}</span>
                </a>
                {!activeCustomPage.published && (
                  <span className="text-xs font-mono-tabular text-amber-600 dark:text-amber-400">
                    Draft Page Preview
                  </span>
                )}
              </div>

              {activeCustomPage.kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {activeCustomPage.kicker}
                </p>
              )}
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] mb-4 text-balance">
                {activeCustomPage.title}
              </h1>
              {activeCustomPage.subtitle && (
                <p className="text-sm sm:text-base text-[#454A56] dark:text-[#B4BAC5] max-w-2xl leading-relaxed">
                  {activeCustomPage.subtitle}
                </p>
              )}
            </div>
          </section>

          {activeCustomPage.sections.length === 0 ? (
            <section className="cms-section-pad cms-bg-alt">
              <div className="cms-container mx-auto px-5 sm:px-8 text-center">
                <p className="text-sm text-[#5B606E] dark:text-[#969BA6]">
                  This page has no sections yet. Add sections, columns, and content blocks from the Admin Dashboard.
                </p>
              </div>
            </section>
          ) : (
            activeCustomPage.sections.map((sec) => (
              <CustomSectionRenderer
                key={sec.id}
                section={sec}
                isDark={isDark}
                onNavigateHref={onNavigate}
              />
            ))
          )}
        </main>
      ) : (
        <main id="main-content">
          <HeroSection
            profile={portfolio.profile}
            contact={portfolio.contact}
            heroContent={portfolio.heroContent}
            heroLayout={design?.heroLayout || 'split'}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onTrackCvEvent={(type) => trackConsentEvent(type)}
            onEnterRecruiterMode={!previewMode ? enterRecruiterMode : undefined}
          />

          <StatsStripSection portfolio={portfolio} />

          {isVisible('about') && (
            <AboutSection
              about={portfolio.about}
              kicker={aboutCfg?.kicker}
              titleOverride={aboutCfg?.title}
            />
          )}

          {isVisible('interests', true) && (
            <BusinessInterestsSection
              kicker={interestsCfg?.kicker}
              title={interestsCfg?.title}
              subtitle={interestsCfg?.subtitle}
            />
          )}

          {isVisible('projects') && (
            <ProjectsSection
              projects={portfolio.projects || []}
              linkedinUrl={portfolio.contact.linkedinUrl}
              onOpenProject={
                previewMode
                  ? undefined
                  : (projectId) => onNavigate?.(`/projects/${encodeURIComponent(projectId)}`)
              }
              kicker={projectsCfg?.kicker}
              title={projectsCfg?.title}
              subtitle={projectsCfg?.subtitle}
            />
          )}

          {isVisible('leadership', true) && (
            <LeadershipExperienceSection
              items={portfolio.leadership || []}
              kicker={leadershipCfg?.kicker}
              title={leadershipCfg?.title}
              subtitle={leadershipCfg?.subtitle}
            />
          )}

          {isVisible('achievements', true) && (
            <AchievementsSection
              items={portfolio.leadership || []}
              kicker={achievementsCfg?.kicker}
              title={achievementsCfg?.title}
              subtitle={achievementsCfg?.subtitle}
            />
          )}

          {isVisible('certifications', true) && (
            <CredentialsGallerySection
              certifications={portfolio.certifications || []}
              journey={portfolio.journey || []}
              kicker={certificationsCfg?.kicker}
              title={certificationsCfg?.title}
              subtitle={certificationsCfg?.subtitle}
            />
          )}

          {isVisible('skills') && (
            <SkillsLeadershipSection
              skills={portfolio.skills || []}
              leadership={portfolio.leadership || []}
              kicker={skillsCfg?.kicker}
              title={skillsCfg?.title}
              leadershipTitle={skillsCfg?.subtitle}
            />
          )}

          {isVisible('resume', true) && (
            <ResumeSection
              contact={portfolio.contact}
              ownerName={ownerName}
              profile={portfolio.profile}
              education={portfolio.education || []}
              leadership={portfolio.leadership || []}
              skills={portfolio.skills || []}
              journey={portfolio.journey || []}
              aboutParagraphs={portfolio.about?.paragraphs || []}
              kicker={resumeCfg?.kicker}
              title={resumeCfg?.title}
              subtitle={resumeCfg?.subtitle}
              onTrackCvEvent={(type) => trackConsentEvent(type)}
              onEnterRecruiterMode={!previewMode ? enterRecruiterMode : undefined}
            />
          )}

          {isVisible('posts', true) && (
            <PostsSection
              posts={portfolio.posts || []}
              ownerName={ownerName}
              kicker={postsCfg?.kicker}
              title={postsCfg?.title}
              subtitle={postsCfg?.subtitle}
            />
          )}

          {isVisible('blog', true) && (
            <BlogSection
              posts={portfolio.blogPosts || []}
              kicker={blogCfg?.kicker}
              title={blogCfg?.title}
              subtitle={blogCfg?.subtitle}
            />
          )}

          {isVisible('journey', false) && (
            <JourneySection
              journey={portfolio.journey || []}
              kicker={journeyCfg?.kicker}
              title={journeyCfg?.title}
              subtitle={journeyCfg?.subtitle}
            />
          )}

          {isVisible('internship', false) && (
            <InternshipUpdateSection
              kicker={internshipCfg?.kicker}
              title={internshipCfg?.title}
              subtitle={internshipCfg?.subtitle}
              internshipUpdate={portfolio.internshipUpdate}
            />
          )}

          {isVisible('testimonials', true) && (
            <TestimonialsSection
              testimonials={portfolio.testimonials || []}
              ownerName={ownerName}
              kicker={testimonialsCfg?.kicker || 'Endorsements & Constructive Feedback'}
              title={testimonialsCfg?.title || 'Verified Reviews & Constructive Notes'}
            />
          )}

          {isVisible('media-kit', true) && (
            <MediaKitSection
              profile={portfolio.profile}
              contact={portfolio.contact}
              design={portfolio.design}
              kicker={mediaKitCfg?.kicker}
              title={mediaKitCfg?.title}
              subtitle={mediaKitCfg?.subtitle}
            />
          )}

          {customSections.map((sec) => (
            <CustomSectionRenderer
              key={sec.id}
              section={sec}
              isDark={isDark}
              onNavigateHref={onNavigate}
            />
          ))}

          {isVisible('contact', true) && (
            <ContactSection
              contact={portfolio.contact}
              ownerName={ownerName}
              headline={portfolio.profile.headline}
              institution={portfolio.profile.institution}
              kicker={contactCfg?.kicker}
              title={contactCfg?.title}
              subtitle={contactCfg?.subtitle}
              availabilityNote={portfolio.profile.careerObjectives}
            />
          )}

          <NewsletterSection ownerName={ownerName} />
        </main>
      )}

      {/* Structured Institutional-Grade Executive Footer */}
      <footer className="border-t border-[#E2DACB] dark:border-[#242833] cms-bg-alt pt-12 pb-8">
        <div className="cms-container mx-auto px-5 sm:px-8 space-y-8">
          {/* Top Columns: Useful Links | Portfolio Sections | Follow Us */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E2DACB] dark:border-[#242833] text-xs">
            {/* Useful Links */}
            <div className="md:col-span-4 space-y-3">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold">
                {t.footer.usefulLinks}
              </p>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[#3B404C] dark:text-[#C8C3B8]">
                <li>
                  <a
                    href="#testimonials"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('#testimonials');
                      }
                    }}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                  >
                    {t.footer.feedback}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('policies')}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer text-left"
                  >
                    {t.footer.websitePolicies}
                  </button>
                </li>
                <li>
                  <a
                    href="#contact"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('#contact');
                      }
                    }}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                  >
                    {t.footer.contactUs}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('help')}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer text-left"
                  >
                    {t.footer.help}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('sitemap')}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer text-left"
                  >
                    {t.footer.sitemap}
                  </button>
                </li>
              </ul>
            </div>

            {/* Portfolio Quick Navigation */}
            <div className="md:col-span-5 space-y-3">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold">
                {ownerName} · {portfolio.profile.tagline || 'Think Beyond. Build With Purpose.'}
              </p>
              <nav aria-label="Footer quick navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#5B606E] dark:text-[#969BA6]">
                {(portfolio.navigation?.items || [])
                  .filter((i) => i.visible !== false)
                  .map((item) => {
                    const href = sanitizeUrl(item.href);
                    return (
                      <a
                        key={item.id}
                        href={href}
                        onClick={(e) => {
                          if (onNavigate && !item.openInNewTab && !href.startsWith('http')) {
                            e.preventDefault();
                            onNavigate(href);
                          }
                        }}
                        className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                      >
                        {translateNavLabel(item.label)}
                      </a>
                    );
                  })}
                {publishedPages
                  .filter(
                    (p) =>
                      !(portfolio.navigation?.items || []).some((n) => n.href === `/${p.slug}`)
                  )
                  .map((p) => (
                    <a
                      key={p.id}
                      href={`/${p.slug}`}
                      onClick={(e) => {
                        if (onNavigate) {
                          e.preventDefault();
                          onNavigate(`/${p.slug}`);
                        }
                      }}
                      className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                    >
                      {p.title}
                    </a>
                  ))}
              </nav>
            </div>

            {/* Follow Us */}
            <div className="md:col-span-3 space-y-3">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold">
                {t.footer.followUs}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-medium text-[#3B404C] dark:text-[#C8C3B8]">
                <a
                  href={sanitizeUrl(portfolio.contact.linkedinUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                >
                  LinkedIn
                </a>
                {flipLinkHref && (
                  <>
                    <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                      ·
                    </span>
                    <a
                      href={flipLinkHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                    >
                      FlipLink CV
                    </a>
                  </>
                )}
                {portfolio.contact.githubUrl && sanitizeUrl(portfolio.contact.githubUrl, '') && (
                  <>
                    <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                      ·
                    </span>
                    <a
                      href={sanitizeUrl(portfolio.contact.githubUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                    >
                      GitHub
                    </a>
                  </>
                )}
                {portfolio.contact.instagramUrl && sanitizeUrl(portfolio.contact.instagramUrl, '') && (
                  <>
                    <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                      ·
                    </span>
                    <a
                      href={sanitizeUrl(portfolio.contact.instagramUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                    >
                      Instagram
                    </a>
                  </>
                )}
                <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                  ·
                </span>
                <a
                  href={`mailto:${portfolio.contact.email}`}
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                >
                  Email
                </a>
                <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                  ·
                </span>
                <a
                  href={floatingWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Clearly Visible Legal & Policies Directory across Desktop, Tablet, and Mobile */}
          {!previewMode && (
            <div
              aria-label="Legal and Policies"
              className="py-6 border-b border-[#E2DACB] dark:border-[#242833] space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href="/policies"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/policies');
                    }
                  }}
                  className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold hover:underline"
                >
                  Legal &amp; Website Policies
                </a>
                <a
                  href="/cookie-policy"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/cookie-policy');
                    }
                  }}
                  className="text-[11px] font-medium text-[#5B606E] dark:text-[#969BA6] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] underline"
                >
                  Cookie Preferences (
                  {analyticsConsent === 'granted'
                    ? 'Analytics On'
                    : analyticsConsent === 'denied'
                      ? 'Essential Only'
                      : 'Choose'}
                  )
                </a>
              </div>

              <nav
                aria-label="Dedicated policy pages"
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-4 gap-y-2.5 text-[#3B404C] dark:text-[#C8C3B8]"
              >
                {getLegalPolicies(ownerName, portfolio.contact.email).map((pol) => (
                  <a
                    key={pol.slug}
                    href={`/${pol.slug}`}
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate(`/${pol.slug}`);
                      }
                    }}
                    className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors truncate"
                  >
                    {pol.title}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {/* Center Ownership, Independent Hosting, Last Updated & Visitor Metrics */}
          <div className="text-center space-y-2.5 text-xs text-[#5B606E] dark:text-[#969BA6]">
            <p className="font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
              {t.footer.contentOwnedPrefix} <span className="uppercase tracking-wider">{ownerName}</span>
            </p>
            <p>
              {t.footer.designedDevelopedPrefix} {ownerName} · {t.footer.independentSite}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 font-mono-tabular">
              {lastUpdatedLabel && (
                <span>
                  {t.footer.lastUpdated}:{' '}
                  <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{lastUpdatedLabel}</span>
                </span>
              )}
              {footerContent.showVisitorCount !== false && (
                <>
                  <span aria-hidden="true" className="text-[#C7BFAE] dark:text-[#2D3240]">
                    ·
                  </span>
                  <span
                    className="font-semibold text-[#9A7B3E] dark:text-[#C9A96E]"
                    title={`Total visitors (${weekLabel}: ${weeklyVisitors.toLocaleString('en-IN')})`}
                  >
                    {t.footer.visitorShort}: {effectiveTotalVisitors.toLocaleString('en-IN')}
                  </span>
                </>
              )}
            </div>

            <p className="text-[11px] text-[#666B77] dark:text-[#787E8A] pt-0.5">
              {footerContent.copyrightText}
            </p>
          </div>

          {/* Bottom Trust & Policies Strip */}
          {!previewMode && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E2DACB]/80 dark:border-[#242833] text-[11px] text-[#5B606E] dark:text-[#969BA6]">
              <span className="font-mono-tabular tracking-wide">
                {t.footer.trustBadgeLine}
              </span>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/privacy-policy');
                    }
                  }}
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                >
                  {t.footer.privacy}
                </a>
                <a
                  href="/terms-and-conditions"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/terms-and-conditions');
                    }
                  }}
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                >
                  {t.footer.terms}
                </a>
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('sitemap')}
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] cursor-pointer"
                >
                  {t.footer.sitemap}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('help')}
                  className="hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] cursor-pointer"
                >
                  {t.footer.help}
                </button>
              </div>
            </div>
          )}
        </div>
      </footer>

      {!previewMode && (
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="no-print fixed bottom-5 left-5 z-30 hidden sm:inline-flex w-10 h-10 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3]/95 dark:bg-[#111318]/95 text-[#0D0F14] dark:text-[#C9A96E] shadow-lg backdrop-blur-md items-center justify-center hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[#C9A96E]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[#9A7B3E]" aria-hidden="true" />
          )}
        </button>
      )}

      {!previewMode && showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="no-print fixed bottom-20 right-5 z-30 w-10 h-10 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3]/95 dark:bg-[#111318]/95 text-[#9A7B3E] dark:text-[#C9A96E] shadow-lg backdrop-blur-md inline-flex items-center justify-center hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {!previewMode && !activeCustomPage && !activeProject && !activePolicySlug && <FloatingSectionNav />}

      {!previewMode && (
        <CommandPaletteModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          portfolio={portfolio}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onEnterRecruiterMode={enterRecruiterMode}
          onNavigateHref={(href) => {
            if (onNavigate) {
              onNavigate(href);
            } else if (href.startsWith('#')) {
              document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
            }
          }}
        />
      )}
    </div>
  );
}
