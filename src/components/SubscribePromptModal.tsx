import { CheckCircle2, Mail, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/translations.ts';
import { SpamProtectionChallenge, type SpamSubmissionFields } from './SpamProtectionChallenge.tsx';

interface SubscribePromptModalProps {
  ownerName: string;
  enabled: boolean;
}

const CHOICE_KEY = 'am_subscribe_choice';

export function SubscribePromptModal({ ownerName, enabled }: SubscribePromptModalProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [spamFields, setSpamFields] = useState<SpamSubmissionFields>({});
  const [spamReset, setSpamReset] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    try {
      const existing = localStorage.getItem(CHOICE_KEY);
      if (existing === 'subscribed' || existing === 'denied') return;
    } catch {
      // Proceed cleanly if storage throws
    }
    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDeny();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleDeny = () => {
    try {
      localStorage.setItem(CHOICE_KEY, 'denied');
    } catch {
      // Ignore storage error
    }
    setOpen(false);
  };

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t.subscribePrompt.invalidEmail);
      return;
    }
    if (!consent) {
      setError('Please tick the consent box to receive newsletter updates.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          name: name.trim(),
          consent: true,
          source: 'modal',
          ...spamFields,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as { ok?: boolean; error?: string })
        : {};
      if (!res.ok || !data.ok) {
        setError(data.error || t.subscribePrompt.invalidEmail);
        return;
      }

      try {
        localStorage.setItem(CHOICE_KEY, 'subscribed');
        sessionStorage.setItem('am_visitor_email', cleanEmail);
        if (name.trim()) {
          sessionStorage.setItem('am_visitor_name', name.trim());
        }
      } catch {
        // Ignore storage error
      }

      setDone(true);
      window.setTimeout(() => {
        setOpen(false);
      }, 1100);
    } catch {
      setError(t.subscribePrompt.invalidEmail);
    } finally {
      setSpamReset((n) => n + 1);
      setSubmitting(false);
    }
  };

  if (!open || !enabled) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-prompt-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#162038] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-blue-700 dark:text-blue-400">
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {ownerName} · {t.subscribePrompt.kicker}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDeny}
            aria-label={t.subscribePrompt.closeAria}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-600 dark:text-slate-300 hover:border-blue-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {done ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-blue-700 dark:text-blue-400 mx-auto" />
              <p className="text-sm font-medium text-[#0B1221] dark:text-white">
                {t.subscribePrompt.successMessage}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h2
                  id="subscribe-prompt-title"
                  className="font-display text-2xl font-medium text-[#0B1221] dark:text-white text-balance"
                >
                  {t.subscribePrompt.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.subscribePrompt.subtitle}
                </p>
              </div>

              <form onSubmit={handleSubscribe} noValidate className="space-y-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.subscribePrompt.namePlaceholder}
                  aria-label={t.subscribePrompt.namePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-[#0B1221] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.subscribePrompt.emailPlaceholder}
                  aria-label={t.subscribePrompt.emailPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-[#0B1221] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>
                    I consent to receive portfolio updates from {ownerName} and can unsubscribe anytime.
                  </span>
                </label>

                <SpamProtectionChallenge
                  action="newsletter_submit"
                  interactive={false}
                  resetSignal={spamReset}
                  onChange={setSpamFields}
                />

                {error && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleDeny}
                    className="px-5 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-300 hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.subscribePrompt.denyAction}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg hover:opacity-92 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    {submitting
                      ? t.subscribePrompt.subscribing
                      : t.subscribePrompt.subscribeAction}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
