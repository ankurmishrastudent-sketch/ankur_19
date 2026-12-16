import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpamProtectionPublicConfig } from '../types/portfolio.ts';

export interface SpamSubmissionFields {
  recaptchaToken?: string;
  challengeToken?: string;
  challengeAnswer?: string;
  websiteHp?: string;
}

interface GrecaptchaApi {
  ready: (cb: () => void) => void;
  render: (
    container: HTMLElement,
    params: {
      sitekey: string;
      theme?: 'light' | 'dark';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => number;
  reset: (widgetId?: number) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
}

interface RecaptchaWindow extends Window {
  grecaptcha?: GrecaptchaApi;
}

let cachedPublicConfig: SpamProtectionPublicConfig | null = null;
let configPromise: Promise<SpamProtectionPublicConfig> | null = null;

async function fetchPublicSpamConfig(): Promise<SpamProtectionPublicConfig> {
  if (cachedPublicConfig) return cachedPublicConfig;
  if (!configPromise) {
    configPromise = fetch('/api/spam-protection/config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Config failed');
        const cfg = (await res.json()) as SpamProtectionPublicConfig;
        cachedPublicConfig = cfg;
        return cfg;
      })
      .catch(() => ({
        enabled: true,
        mode: 'builtin' as const,
        siteKey: null,
        googleRecaptchaConfigured: false,
      }));
  }
  return configPromise;
}

function loadGoogleRecaptchaScript(siteKey?: string | null, isV3?: boolean): Promise<GrecaptchaApi> {
  return new Promise((resolve, reject) => {
    const w = window as RecaptchaWindow;
    if (w.grecaptcha?.ready) {
      w.grecaptcha.ready(() => {
        if (w.grecaptcha) resolve(w.grecaptcha);
        else reject(new Error('reCAPTCHA unavailable'));
      });
      return;
    }

    const src = isV3 && siteKey
      ? `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`
      : 'https://www.google.com/recaptcha/api.js?render=explicit';

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://www.google.com/recaptcha/api.js"]'
    );
    const waitReady = () => {
      const api = (window as RecaptchaWindow).grecaptcha;
      if (!api?.ready) {
        reject(new Error('Google reCAPTCHA did not initialize.'));
        return;
      }
      api.ready(() => resolve(api));
    };

    if (existing) {
      existing.addEventListener('load', waitReady, { once: true });
      window.setTimeout(() => {
        if ((window as RecaptchaWindow).grecaptcha?.ready) waitReady();
      }, 1500);
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = waitReady;
    script.onerror = () => reject(new Error('Failed to load Google reCAPTCHA script.'));
    document.head.appendChild(script);
  });
}

interface SpamProtectionChallengeProps {
  action: string;
  interactive?: boolean;
  resetSignal?: number;
  onChange: (fields: SpamSubmissionFields) => void;
}

export function SpamProtectionChallenge({
  action,
  interactive = true,
  resetSignal = 0,
  onChange,
}: SpamProtectionChallengeProps) {
  const [config, setConfig] = useState<SpamProtectionPublicConfig | null>(cachedPublicConfig);
  const [challengePrompt, setChallengePrompt] = useState<string>('');
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [challengeAnswer, setChallengeAnswer] = useState<string>('');
  const [recaptchaToken, setRecaptchaToken] = useState<string>('');
  const [websiteHp, setWebsiteHp] = useState<string>('');
  const [loadingChallenge, setLoadingChallenge] = useState<boolean>(false);
  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const loadBuiltinChallenge = useCallback(async () => {
    setLoadingChallenge(true);
    try {
      const res = await fetch('/api/spam-protection/challenge', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { prompt?: string; challengeToken?: string };
      setChallengePrompt(data.prompt || '');
      setChallengeToken(data.challengeToken || '');
      setChallengeAnswer('');
    } catch {
      // Non-blocking fallback
    } finally {
      setLoadingChallenge(false);
    }
  }, []);

  // Load config + initial challenge
  useEffect(() => {
    let active = true;
    void fetchPublicSpamConfig().then((cfg) => {
      if (!active) return;
      setConfig(cfg);
      if (cfg.mode === 'builtin') {
        void loadBuiltinChallenge();
      }
    });
    return () => {
      active = false;
    };
  }, [loadBuiltinChallenge]);

  // Refresh challenge when parent form submits (resetSignal increments)
  useEffect(() => {
    if (resetSignal === 0) return;
    setChallengeAnswer('');
    setRecaptchaToken('');
    if (config?.mode === 'google_v2' && widgetIdRef.current !== null) {
      try {
        (window as RecaptchaWindow).grecaptcha?.reset(widgetIdRef.current);
      } catch {
        // Ignore reset failure
      }
    } else if (config?.mode === 'google_v3' && config.siteKey) {
      void loadGoogleRecaptchaScript(config.siteKey, true)
        .then((api) => api.execute(config.siteKey!, { action }))
        .then((tok) => setRecaptchaToken(tok))
        .catch(() => {});
    } else {
      void loadBuiltinChallenge();
    }
  }, [resetSignal, config, action, loadBuiltinChallenge]);

  // Render Google reCAPTCHA v2 or execute v3 when Google keys are present
  useEffect(() => {
    if (!config?.googleRecaptchaConfigured || !config.siteKey) return;
    let active = true;
    const siteKey = config.siteKey;

    if (config.mode === 'google_v3') {
      const refreshV3 = () => {
        void loadGoogleRecaptchaScript(siteKey, true)
          .then((api) => api.execute(siteKey, { action }))
          .then((token) => {
            if (active) setRecaptchaToken(token);
          })
          .catch(() => {});
      };
      refreshV3();
      const timer = window.setInterval(refreshV3, 90_000);
      return () => {
        active = false;
        window.clearInterval(timer);
      };
    }

    if (config.mode === 'google_v2' && interactive && widgetContainerRef.current) {
      void loadGoogleRecaptchaScript(siteKey, false)
        .then((api) => {
          if (!active || !widgetContainerRef.current) return;
          if (widgetIdRef.current !== null) return;
          const isDark = document.documentElement.classList.contains('dark');
          widgetIdRef.current = api.render(widgetContainerRef.current, {
            sitekey: siteKey,
            theme: isDark ? 'dark' : 'light',
            callback: (tok: string) => setRecaptchaToken(tok),
            'expired-callback': () => setRecaptchaToken(''),
            'error-callback': () => setRecaptchaToken(''),
          });
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [config, interactive, action]);

  // Propagate current spam-protection fields upward whenever any field updates
  useEffect(() => {
    onChangeRef.current({
      recaptchaToken: recaptchaToken || undefined,
      challengeToken: challengeToken || undefined,
      challengeAnswer: challengeAnswer || undefined,
      websiteHp: websiteHp || undefined,
    });
  }, [recaptchaToken, challengeToken, challengeAnswer, websiteHp]);

  return (
    <div className="space-y-1.5">
      {/* Hidden Honeypot field to trap automated form bots (never visible to human visitors) */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`hp-${action}`}>Leave this field blank</label>
        <input
          id={`hp-${action}`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHp}
          onChange={(e) => setWebsiteHp(e.target.value)}
        />
      </div>

      {!interactive ? null : config?.googleRecaptchaConfigured && config.mode === 'google_v2' ? (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] inline-block">
          <div ref={widgetContainerRef} />
        </div>
      ) : config?.googleRecaptchaConfigured && config.mode === 'google_v3' ? (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-2 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>Protected by Google reCAPTCHA</span>
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400">v3 Active</span>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1221] dark:text-white">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Human Verification *</span>
            </span>
            <span className="text-xs font-mono-tabular px-2.5 py-1 rounded-lg bg-white dark:bg-[#0B1221] border border-slate-200 dark:border-[#1B2845] text-[#0B1221] dark:text-slate-100">
              {loadingChallenge ? '...' : challengePrompt || 'Loading check...'}
            </span>
            <input
              type="text"
              inputMode="numeric"
              required
              value={challengeAnswer}
              onChange={(e) => setChallengeAnswer(e.target.value.replace(/[^0-9-]/g, '').slice(0, 4))}
              placeholder="Answer"
              aria-label={`Human verification: ${challengePrompt}`}
              className="w-20 px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] text-[#0B1221] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadBuiltinChallenge()}
              title="Refresh verification question"
              aria-label="Refresh verification question"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-500 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingChallenge ? 'animate-spin' : ''}`} />
            </button>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Anti-Spam Shield
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
