import { BarChart3, Check, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

export const CONSENT_STORAGE_KEY = 'am_analytics_consent';
const VITALS_REPORTED_KEY = 'am_vitals_sent';

function updateGoogleAnalyticsConsent(consent: 'granted' | 'denied', measurementId: string): void {
  const w = window as unknown as {
    dataLayer?: unknown[][];
    gtag?: (...args: unknown[]) => void;
  };
  if (consent === 'denied') {
    w.gtag?.('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    return;
  }

  const cleanId = measurementId.trim();
  if (!cleanId || !/^(G|AW|DC)-[A-Z0-9-]+$/i.test(cleanId)) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag =
    w.gtag ||
    function gtag(...args: unknown[]) {
      w.dataLayer?.push(args);
    };
  w.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
  });
  w.gtag('consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  w.gtag('js', new Date());
  w.gtag('config', cleanId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  if (!document.getElementById('am-gtag-script')) {
    const script = document.createElement('script');
    script.id = 'am-gtag-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    document.head.appendChild(script);
  }
}

interface ConsentAnalyticsBannerProps {
  disabled?: boolean;
  consent: 'granted' | 'denied' | null;
  onConsentChange: (choice: 'granted' | 'denied') => void;
  onOpenCookiePolicy?: () => void;
}

export function ConsentAnalyticsBanner({
  disabled = false,
  consent,
  onConsentChange,
  onOpenCookiePolicy,
}: ConsentAnalyticsBannerProps) {
  const gaMeasurementId = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();

  // Measure Core Web Vitals ONLY when user explicitly consented to analytics
  useEffect(() => {
    if (
      disabled ||
      consent !== 'granted' ||
      typeof window === 'undefined' ||
      typeof PerformanceObserver === 'undefined'
    ) {
      return;
    }
    try {
      if (sessionStorage.getItem(VITALS_REPORTED_KEY) === '1') return;
    } catch {
      // Continue
    }

    let lcpMs: number | undefined;
    let fcpMs: number | undefined;
    let cls = 0;
    let ttfbMs: number | undefined;

    try {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navEntries && navEntries[0]) {
        const nav = navEntries[0];
        if (nav.responseStart > 0) {
          ttfbMs = Math.round(nav.responseStart - nav.requestStart);
        }
      }
      const paintEntries = performance.getEntriesByType('paint');
      for (const p of paintEntries) {
        if (p.name === 'first-contentful-paint') {
          fcpMs = Math.round(p.startTime);
        }
      }
    } catch {
      // Ignore unsupported performance timing APIs
    }

    const observers: PerformanceObserver[] = [];
    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) lcpMs = Math.round(last.startTime);
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch {
      // Ignore
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { value?: number; hadRecentInput?: boolean }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            cls += entry.value;
          }
        }
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch {
      // Ignore
    }

    const sendVitals = () => {
      for (const obs of observers) {
        try {
          obs.disconnect();
        } catch {
          // Ignore
        }
      }
      if (lcpMs === undefined && fcpMs === undefined && ttfbMs === undefined) return;
      try {
        sessionStorage.setItem(VITALS_REPORTED_KEY, '1');
      } catch {
        // Ignore
      }
      const payload = JSON.stringify({
        lcpMs,
        fcpMs,
        cls: Number(cls.toFixed(3)),
        ttfbMs,
        analyticsConsent: 'granted',
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/analytics/vitals', new Blob([payload], { type: 'application/json' }));
      } else {
        fetch('/api/analytics/vitals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    };

    const timer = window.setTimeout(sendVitals, 4500);
    return () => {
      window.clearTimeout(timer);
      for (const obs of observers) {
        try {
          obs.disconnect();
        } catch {
          // Ignore
        }
      }
    };
  }, [consent, disabled]);

  // Apply consent updates even after the Analytics script has already loaded.
  useEffect(() => {
    if (disabled || consent === null) return;
    updateGoogleAnalyticsConsent(consent, gaMeasurementId);
  }, [consent, disabled, gaMeasurementId]);

  if (disabled || consent !== null) return null;

  return (
    <aside
      aria-label="Cookie and analytics consent"
      className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,460px)] rounded-2xl border border-[#E2DACB] dark:border-[#C9A96E]/35 bg-[#FAF8F3]/95 dark:bg-[#111318]/95 backdrop-blur-xl shadow-2xl p-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#C9A96E]/15 border border-[#C9A96E]/35 flex items-center justify-center shrink-0">
          <BarChart3 className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#0D0F14] dark:text-[#FAF8F3] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                <span>Cookies &amp; Privacy Preferences</span>
              </p>
              <p className="text-[11px] text-[#5B606E] dark:text-[#969BA6] leading-relaxed mt-1">
                Essential browser storage remembers theme and language. Allow optional analytics and speed diagnostics?{' '}
                {onOpenCookiePolicy && (
                  <button
                    type="button"
                    onClick={onOpenCookiePolicy}
                    className="font-semibold text-[#9A7B3E] dark:text-[#C9A96E] underline cursor-pointer"
                  >
                    Cookie Policy
                  </button>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onConsentChange('denied')}
              aria-label="Reject non-essential analytics"
              className="p-1 text-[#666B77] hover:text-[#0D0F14] dark:hover:text-[#FAF8F3] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConsentChange('granted')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg cms-accent-bg cursor-pointer"
            >
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Accept Analytics</span>
            </button>
            <button
              type="button"
              onClick={() => onConsentChange('denied')}
              className="px-3 py-1.5 text-[11px] font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
