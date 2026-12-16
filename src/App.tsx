import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ConsentAnalyticsBanner, CONSENT_STORAGE_KEY } from './components/ConsentAnalyticsBanner.tsx';
import { ExecutiveCursor } from './components/ExecutiveCursor.tsx';
import { LegalModal, type LegalDocType } from './components/LegalModal.tsx';
import { NotFoundPage } from './components/NotFoundPage.tsx';
import { PortfolioLoader } from './components/PortfolioLoader.tsx';
import { PortfolioSiteView } from './components/PortfolioSiteView.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { SubscribePromptModal } from './components/SubscribePromptModal.tsx';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard }))
);
import { getLegalPolicies, type PolicySlug } from './data/legalPolicies.ts';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio.ts';
import { LanguageProvider } from './i18n/translations.ts';
import type { PortfolioData } from './types/portfolio.ts';
import { normalizePortfolioData } from './utils/portfolioNormalize.ts';
import { subscribePortfolioUpdates } from './utils/portfolioSync.ts';
import { sanitizeUrl } from './utils/safeUrl.ts';

interface RouteState {
  kind: 'home' | 'admin' | 'policy' | 'project' | 'custom';
  slug?: string;
  projectId?: string;
  policySlug?: PolicySlug | 'hub';
}

const POLICY_SLUG_MAP: Record<string, PolicySlug | 'hub'> = {
  policies: 'hub',
  privacy: 'privacy-policy',
  'privacy-policy': 'privacy-policy',
  terms: 'terms-and-conditions',
  'terms-and-conditions': 'terms-and-conditions',
  'cookie-policy': 'cookie-policy',
  disclaimer: 'disclaimer',
  'copyright-intellectual-property': 'copyright-intellectual-property',
  'ai-assistant-disclaimer': 'ai-assistant-disclaimer',
  'contact-communication-policy': 'contact-communication-policy',
  'data-retention-deletion-policy': 'data-retention-deletion-policy',
  'accessibility-statement': 'accessibility-statement',
  'external-links-disclaimer': 'external-links-disclaimer',
};

function getRouteState(): RouteState {
  const path = window.location.pathname;
  if (
    path === '/admin' ||
    window.location.hash === '#admin' ||
    new URLSearchParams(window.location.search).get('admin') === '1'
  ) {
    return { kind: 'admin' };
  }
  if (path.startsWith('/projects/')) {
    const rawId = path.slice('/projects/'.length).replace(/\/+$/, '');
    try {
      const projectId = decodeURIComponent(rawId);
      if (projectId) return { kind: 'project', projectId };
    } catch {
      if (rawId) return { kind: 'project', projectId: rawId };
    }
  }
  const cleanSegment = path.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleanSegment && POLICY_SLUG_MAP[cleanSegment]) {
    return { kind: 'policy', policySlug: POLICY_SLUG_MAP[cleanSegment] };
  }
  if (path === '/' || path === '') return { kind: 'home' };
  const slug = path.replace(/^\/+|\/+$/g, '');
  return { kind: 'custom', slug };
}

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioData>(() =>
    normalizePortfolioData(DEFAULT_PORTFOLIO)
  );
  const [visitorCount, setVisitorCount] = useState<number>(1);
  const [weeklyVisitors, setWeeklyVisitors] = useState<number>(1);
  const [weeklyVisits, setWeeklyVisits] = useState<number>(1);
  const [weekLabel, setWeekLabel] = useState<string>('This Week (Till Sun)');
  const [route, setRoute] = useState<RouteState>(() => getRouteState());
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [analyticsConsent, setAnalyticsConsent] = useState<'granted' | 'denied' | null>(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved === 'granted' || saved === 'denied') return saved;
    } catch {
      // Ignore storage error
    }
    return null;
  });

  const handleUpdateAnalyticsConsent = useCallback((choice: 'granted' | 'denied' | null) => {
    setAnalyticsConsent(choice);
    try {
      if (choice === null) {
        localStorage.removeItem(CONSENT_STORAGE_KEY);
      } else {
        localStorage.setItem(CONSENT_STORAGE_KEY, choice);
      }
      if (choice !== 'granted') {
        localStorage.removeItem('am_unique_visitor_id');
        localStorage.removeItem('am_visitor_count_cache');
      }
    } catch {
      // Ignore storage error
    }
    if (choice !== 'granted') {
      setVisitorCount(1);
      setWeeklyVisitors(1);
      setWeeklyVisits(1);
    }
  }, []);

  const hasExplicitThemeRef = useRef<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('am_theme');
      if (saved === 'light' || saved === 'dark') {
        hasExplicitThemeRef.current = true;
        return saved === 'dark';
      }
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return true;
    } catch {
      return true;
    }
  });

  const handleToggleTheme = () => {
    hasExplicitThemeRef.current = true;
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('am_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Unique-session portfolio visitor counter
  useEffect(() => {
    if (analyticsConsent !== 'granted') return;
    let active = true;
    const SESSION_KEY = 'am_unique_visitor_id';
    const LOCAL_COUNT_KEY = 'am_visitor_count_cache';

    let sessionId = '';
    try {
      const existing = localStorage.getItem(SESSION_KEY);
      if (existing) {
        sessionId = existing;
      } else {
        sessionId = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        localStorage.setItem(SESSION_KEY, sessionId);
      }
      const cachedCount = Number(localStorage.getItem(LOCAL_COUNT_KEY) || '0');
      setVisitorCount(Math.max(1, cachedCount));
    } catch {
      sessionId = `vis_${Date.now()}`;
    }

    fetch('/api/visitors/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, analyticsConsent }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          totalVisitors?: number;
          weeklyVisitors?: number;
          weeklyVisits?: number;
          weekLabel?: string;
        };
      })
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.totalVisitors === 'number') {
          const count = Math.max(1, data.totalVisitors);
          setVisitorCount(count);
          try {
            localStorage.setItem(LOCAL_COUNT_KEY, String(count));
          } catch {
            // Ignore
          }
        }
        if (typeof data.weeklyVisitors === 'number') {
          setWeeklyVisitors(Math.max(1, data.weeklyVisitors));
        }
        if (typeof data.weeklyVisits === 'number') {
          setWeeklyVisits(Math.max(1, data.weeklyVisits));
        }
        if (data.weekLabel) {
          setWeekLabel(data.weekLabel);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [analyticsConsent]);

  void weeklyVisits;

  // Send a "Thank you for visiting" email once when a visitor who entered their email leaves
  useEffect(() => {
    const sendThankYouOnLeave = () => {
      try {
        const visitorEmail = (sessionStorage.getItem('am_visitor_email') || '').trim();
        const visitorName = (sessionStorage.getItem('am_visitor_name') || '').trim();
        const alreadySent = sessionStorage.getItem('am_thankyou_sent');
        if (!visitorEmail || alreadySent === visitorEmail) return;
        const sessionId = localStorage.getItem('am_unique_visitor_id') || '';
        const payload = JSON.stringify({
          email: visitorEmail,
          name: visitorName,
          sessionId,
        });
        sessionStorage.setItem('am_thankyou_sent', visitorEmail);
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/visitors/thank-you', blob);
        } else {
          fetch('/api/visitors/thank-you', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        // Ignore storage errors
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        sendThankYouOnLeave();
      }
    };

    window.addEventListener('pagehide', sendThankYouOnLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', sendThankYouOnLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Silent background portfolio sync on load and every 5 minutes (300,000ms)
  const syncVersionRef = useRef<string>('');
  const fetchLatestPortfolio = useCallback(async () => {
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const data = (await res.json()) as PortfolioData;
      if (data && data.profile) {
        const nextVersion = data.syncVersion || data.updatedAt;
        if (nextVersion !== syncVersionRef.current) {
          syncVersionRef.current = nextVersion;
          const normalized = normalizePortfolioData(data);
          setPortfolio(normalized);
        }
      }
    } catch {
      // Preserve current state on network blips
    }
  }, []);

  useEffect(() => {
    void fetchLatestPortfolio();
    const syncTimer = window.setInterval(() => {
      void fetchLatestPortfolio();
    }, 300_000);
    const unsubSync = subscribePortfolioUpdates(() => {
      void fetchLatestPortfolio();
    });
    const onFocus = () => {
      void fetchLatestPortfolio();
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatestPortfolio();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(syncTimer);
      unsubSync();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [fetchLatestPortfolio]);

  const activeCustomPage =
    route.kind === 'custom'
      ? (portfolio.customPages || []).find(
          (p) => p.published && p.slug.toLowerCase() === (route.slug || '').toLowerCase()
        ) || null
      : null;

  const activeProject =
    route.kind === 'project'
      ? (portfolio.projects || []).find((p) => p.id === route.projectId) || null
      : null;

  const activePolicySlug = route.kind === 'policy' ? route.policySlug || 'hub' : null;

  useEffect(() => {
    const ownerName = portfolio.profile.fullName || 'Ankur Mishra';
    const headline = portfolio.profile.headline || 'BBA (Entrepreneurship) Student';
    const institution = portfolio.profile.institution || 'IIM Udaipur';
    if (route.kind === 'admin') {
      document.title = `Owner Dashboard — ${ownerName}`;
    } else if (route.kind === 'policy') {
      const matchedPolicy = getLegalPolicies(ownerName, portfolio.contact.email).find(
        (p) => p.slug === activePolicySlug
      );
      document.title = matchedPolicy
        ? `${matchedPolicy.title} — ${ownerName}`
        : `Legal & Website Policies — ${ownerName}`;
    } else if (route.kind === 'project' && activeProject) {
      document.title = `${activeProject.title} — ${ownerName}`;
    } else if (route.kind === 'project') {
      document.title = `Project Not Found — ${ownerName}`;
    } else if (route.kind === 'custom' && activeCustomPage) {
      document.title = `${activeCustomPage.title} — ${ownerName}`;
    } else if (route.kind === 'custom') {
      document.title = `Page Not Found — ${ownerName}`;
    } else {
      document.title = `${ownerName} — ${headline} | ${institution}`;
    }
  }, [
    route.kind,
    activePolicySlug,
    activeCustomPage,
    activeProject,
    portfolio.profile.fullName,
    portfolio.profile.headline,
    portfolio.profile.institution,
    portfolio.contact.email,
  ]);

  // Section view tracking for genuine analytics (strictly gated on analytics consent)
  useEffect(() => {
    if (
      analyticsConsent !== 'granted' ||
      route.kind === 'admin' ||
      route.kind === 'policy' ||
      (route.kind === 'custom' && !activeCustomPage) ||
      route.kind === 'project'
    ) {
      return;
    }
    const seen = new Set<string>();
    const builtInIds = [
      'about',
      'interests',
      'projects',
      'leadership',
      'achievements',
      'certifications',
      'skills',
      'education',
      'resume',
      'posts',
      'blog',
      'journey',
      'media-kit',
      'book-meeting',
      'contact',
      'internship',
      'testimonials',
      'newsletter',
    ];
    const customIds = (portfolio.customSections || []).map((s) => s.anchorId);
    const ids = Array.from(new Set([...builtInIds, ...customIds]));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          if (entry.isIntersecting && id && !seen.has(id)) {
            seen.add(id);
            fetch('/api/analytics/event', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'section_view',
                section: id,
                analyticsConsent: 'granted',
              }),
            }).catch(() => {});
          }
        }
      },
      { threshold: 0.25 }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [analyticsConsent, route.kind, activeCustomPage, portfolio.customSections]);

  // URL / Shortcut Routing
  useEffect(() => {
    const syncRouteFromUrl = () => {
      const next = getRouteState();
      setRoute(next);
      setLegalDoc(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
      if (!key) return;
      if (
        (e.altKey && e.shiftKey && key === 'a') ||
        ((e.ctrlKey || e.metaKey) && e.altKey && key === 'a')
      ) {
        e.preventDefault();
        history.pushState(null, '', '/admin');
        setRoute({ kind: 'admin' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('hashchange', syncRouteFromUrl);
    window.addEventListener('popstate', syncRouteFromUrl);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromUrl);
      window.removeEventListener('popstate', syncRouteFromUrl);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const openAdmin = () => {
    history.pushState(null, '', '/admin');
    setRoute({ kind: 'admin' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeAdmin = () => {
    history.replaceState(null, '', '/');
    setRoute({ kind: 'home' });
  };

  const handleGoHome = () => {
    history.replaceState(null, '', '/');
    setRoute({ kind: 'home' });
    setLegalDoc(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (href: string) => {
    if (!href) return;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      const safeHref = sanitizeUrl(href, '');
      if (safeHref) {
        const link = document.createElement('a');
        link.href = safeHref;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      return;
    }
    if (href.startsWith('mailto:') || href.startsWith('tel:')) {
      window.location.href = href;
      return;
    }
    if (href === '/' || href === '#top') {
      history.pushState(null, '', '/');
      setRoute({ kind: 'home' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (href.startsWith('#')) {
      const targetId = href.slice(1);
      if (route.kind !== 'home') {
        history.pushState(null, '', `/${href}`);
        setRoute({ kind: 'home' });
        window.setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    if (href.startsWith('/')) {
      const clean = href.replace(/^\/+|\/+$/g, '').split('#')[0];
      if (clean === 'admin') {
        openAdmin();
        return;
      }
      const matchedPolicy = POLICY_SLUG_MAP[clean.toLowerCase()];
      if (matchedPolicy) {
        const canonicalPath = matchedPolicy === 'hub' ? '/policies' : `/${matchedPolicy}`;
        history.pushState(null, '', canonicalPath);
        setRoute({ kind: 'policy', policySlug: matchedPolicy });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (clean.startsWith('projects/')) {
        const rawProj = clean.slice('projects/'.length);
        let projectId = rawProj;
        try {
          projectId = decodeURIComponent(rawProj);
        } catch {
          // keep raw
        }
        history.pushState(null, '', href);
        setRoute({ kind: 'project', projectId });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      history.pushState(null, '', href);
      setRoute({ kind: 'custom', slug: clean });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (route.kind === 'admin') {
    return (
      <LanguageProvider>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#07080A] flex items-center justify-center p-6">
              <p className="text-sm text-[#5B606E] dark:text-[#969BA6]">Loading owner workspace...</p>
            </div>
          }
        >
          <AdminDashboard
            portfolio={portfolio}
            onPublished={(updated) => {
              const normalized = normalizePortfolioData(updated);
              syncVersionRef.current = normalized.syncVersion || normalized.updatedAt;
              setPortfolio(normalized);
              if (!hasExplicitThemeRef.current && normalized.design?.defaultTheme) {
                setIsDark(normalized.design.defaultTheme !== 'light');
              }
            }}
            onClose={closeAdmin}
          />
        </Suspense>
      </LanguageProvider>
    );
  }

  if ((route.kind === 'custom' && !activeCustomPage) || (route.kind === 'project' && !activeProject)) {
    return (
      <LanguageProvider>
        <NotFoundPage
          ownerName={portfolio.profile.fullName}
          onGoHome={handleGoHome}
          onNavigate={handleNavigate}
        />
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      {route.kind === 'home' && (
        <PortfolioLoader fullName={portfolio.profile.fullName || 'Ankur Mishra'} />
      )}
      <ExecutiveCursor />
      <OfflineIndicator />

      <PortfolioSiteView
        portfolio={portfolio}
        totalVisitors={visitorCount}
        weeklyVisitors={weeklyVisitors}
        weekLabel={weekLabel}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        activeCustomPage={activeCustomPage}
        activeProject={activeProject}
        activePolicySlug={activePolicySlug}
        analyticsConsent={analyticsConsent}
        onUpdateAnalyticsConsent={handleUpdateAnalyticsConsent}
        onNavigate={handleNavigate}
        onOpenAdmin={openAdmin}
        onOpenLegal={(doc) => {
          if (doc === 'privacy') handleNavigate('/privacy-policy');
          else if (doc === 'terms') handleNavigate('/terms-and-conditions');
          else if (doc === 'policies') handleNavigate('/policies');
          else setLegalDoc(doc);
        }}
      />

      <ConsentAnalyticsBanner
        disabled={Boolean(legalDoc)}
        consent={analyticsConsent}
        onConsentChange={(choice) => handleUpdateAnalyticsConsent(choice)}
        onOpenCookiePolicy={() => handleNavigate('/cookie-policy')}
      />

      <SubscribePromptModal
        ownerName={portfolio.profile.fullName}
        enabled
      />

      <LegalModal
        docType={legalDoc}
        ownerName={portfolio.profile.fullName}
        ownerEmail={portfolio.contact.email}
        portfolio={portfolio}
        onNavigate={handleNavigate}
        onClose={() => {
          setLegalDoc(null);
        }}
      />
    </LanguageProvider>
  );
}
