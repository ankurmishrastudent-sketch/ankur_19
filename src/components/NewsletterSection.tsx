import { AlertCircle, CheckCircle2, Mail, Send, UserMinus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SpamProtectionChallenge, type SpamSubmissionFields } from './SpamProtectionChallenge.tsx';

interface NewsletterSectionProps {
  ownerName: string;
}

export function NewsletterSection({ ownerName }: NewsletterSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [spamFields, setSpamFields] = useState<SpamSubmissionFields>({});
  const [thankYouRecipient, setThankYouRecipient] = useState<{
    displayName: string;
    email: string;
    message: string;
  } | null>(null);
  const [spamReset, setSpamReset] = useState(0);

  const [showUnsubscribeForm, setShowUnsubscribeForm] = useState(false);
  const [unsubEmail, setUnsubEmail] = useState('');
  const [unsubBusy, setUnsubBusy] = useState(false);
  const [unsubNotice, setUnsubNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('unsubscribe');
    if (!token) return;

    let active = true;
    setUnsubBusy(true);
    fetch(`/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!active) return;
        if (res.ok && data.ok) {
          setShowUnsubscribeForm(true);
          setUnsubNotice({
            type: 'success',
            text:
              data.message ||
              'You have been unsubscribed cleanly and will no longer receive newsletter updates.',
          });
          try {
            localStorage.setItem('am_subscribe_choice', 'denied');
          } catch {
            // Ignore storage error
          }
        } else {
          setShowUnsubscribeForm(true);
          setUnsubNotice({
            type: 'error',
            text: data.error || 'Unable to verify unsubscribe link.',
          });
        }
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete('unsubscribe');
        window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}#newsletter`);
        document.getElementById('newsletter')?.scrollIntoView({ behavior: 'smooth' });
      })
      .catch(() => {
        if (!active) return;
        setShowUnsubscribeForm(true);
        setUnsubNotice({
          type: 'error',
          text: 'Network error while processing unsubscribe request.',
        });
      })
      .finally(() => {
        if (active) setUnsubBusy(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!consent) {
      setStatus({
        type: 'error',
        text: 'Please tick the consent box to confirm you agree to receive newsletter emails.',
      });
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
          source: 'homepage',
          ...spamFields,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as {
            ok?: boolean;
            alreadySubscribed?: boolean;
            message?: string;
            error?: string;
          })
        : {};

      if (data.alreadySubscribed) {
        setStatus({
          type: 'info',
          text: data.error || 'This email address is already subscribed to newsletter updates.',
        });
        return;
      }

      if (!res.ok || !data.ok) {
        setStatus({
          type: 'error',
          text: data.error || 'Unable to subscribe right now. Please try again.',
        });
        return;
      }

      try {
        localStorage.setItem('am_subscribe_choice', 'subscribed');
        sessionStorage.setItem('am_visitor_email', cleanEmail);
        if (name.trim()) {
          sessionStorage.setItem('am_visitor_name', name.trim());
        }
      } catch {
        // Ignore storage errors
      }

      setThankYouRecipient({
        displayName: name.trim() || cleanEmail.split('@')[0] || 'Subscriber',
        email: cleanEmail,
        message:
          data.message ||
          `Subscribed with consent! Welcome to ${ownerName}'s newsletter updates.`,
      });
      setStatus({
        type: 'success',
        text:
          data.message ||
          `Subscribed with consent! Welcome to ${ownerName}'s newsletter updates.`,
      });
      setName('');
      setEmail('');
      setConsent(false);
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error while subscribing. Please try again.',
      });
    } finally {
      setSpamReset((n) => n + 1);
      setSubmitting(false);
    }
  };

  const handleManualUnsubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setUnsubNotice(null);
    const cleanEmail = unsubEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setUnsubNotice({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setUnsubBusy(true);
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setUnsubNotice({
          type: 'error',
          text: data.error || 'Unable to process unsubscribe request.',
        });
        return;
      }
      setUnsubNotice({
        type: 'success',
        text:
          data.message ||
          'If that address was subscribed, it has been unsubscribed cleanly.',
      });
      setUnsubEmail('');
    } catch {
      setUnsubNotice({
        type: 'error',
        text: 'Network error while unsubscribing. Please try again.',
      });
    } finally {
      setUnsubBusy(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#8E93A1] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]';

  return (
    <section
      id="newsletter"
      className="cms-section-pad cms-bg-primary border-t border-[#E2DACB] dark:border-[#242833] scroll-mt-24"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <div className="rounded-2xl border border-[#E2DACB] dark:border-[#242833] exec-glass p-6 sm:p-10 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular exec-gold-text">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Newsletter &amp; Updates</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
                Subscribe to Updates
              </h2>
              <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                Receive occasional updates from {ownerName} on new projects, published insights,
                academic learning milestones, and portfolio announcements.
              </p>
              <p className="text-xs text-[#646978] dark:text-[#8E93A1]">
                Permission-based emails only — no spam, and one-click unsubscribe in every email.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsubscribeForm((prev) => !prev);
                    setUnsubNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#646978] dark:text-[#A4A8B4] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer"
                >
                  <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {showUnsubscribeForm
                      ? 'Hide unsubscribe form'
                      : 'Already subscribed? Unsubscribe anytime'}
                  </span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {thankYouRecipient ? (
                <div
                  role="status"
                  className="p-6 sm:p-7 rounded-2xl border border-[#C9A96E]/45 bg-[#FAF8F3] dark:bg-[#07080A] space-y-3"
                >
                  <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                    Subscription Confirmed
                  </p>
                  <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                    Thank you, {thankYouRecipient.displayName}!
                  </h3>
                  <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                    {thankYouRecipient.message} Updates will be sent to{' '}
                    <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                      {thankYouRecipient.email}
                    </span>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setThankYouRecipient(null);
                      setStatus(null);
                    }}
                    className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#C9A96E] cursor-pointer"
                  >
                    Subscribe another address
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="home-newsletter-name"
                        className="block text-xs font-medium text-[#2B303D] dark:text-[#D5D1C8] mb-1.5"
                      >
                        Your Name (Optional)
                      </label>
                      <input
                        id="home-newsletter-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aarav Verma"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="home-newsletter-email"
                        className="block text-xs font-medium text-[#2B303D] dark:text-[#D5D1C8] mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="home-newsletter-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[#646978] dark:text-[#A4A8B4] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 rounded border-[#E2DACB] dark:border-[#242833] text-[#C9A96E] focus:ring-[#C9A96E] cursor-pointer"
                    />
                    <span>
                      I consent to receive portfolio updates, new project announcements, and
                      articles from {ownerName}, and understand I can unsubscribe or request deletion at any time under our{' '}
                      <a href="/privacy-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>

                  <SpamProtectionChallenge
                    action="newsletter_submit"
                    interactive={false}
                    resetSignal={spamReset}
                    onChange={setSpamFields}
                  />

                  {status && (
                    <div
                      role="alert"
                      className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
                        status.type === 'success'
                          ? 'border-[#C9A96E]/45 bg-[#F1ECE2] dark:bg-[#191C24] text-[#0D0F14] dark:text-[#FAF8F3]'
                          : status.type === 'info'
                            ? 'border-amber-500/35 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                            : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      {status.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 exec-gold-text" />
                      ) : (
                        <AlertCircle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            status.type === 'info' ? 'text-amber-600' : 'text-rose-600'
                          }`}
                        />
                      )}
                      <span>{status.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg cms-accent-bg hover:opacity-92 disabled:opacity-60 transition-opacity cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'Subscribing...' : 'Subscribe to Updates'}</span>
                  </button>
                </form>
              )}

              {showUnsubscribeForm && (
                <div className="pt-4 border-t border-[#E2DACB] dark:border-[#242833] space-y-3">
                  <p className="text-xs font-medium text-[#2B303D] dark:text-[#D5D1C8]">
                    Unsubscribe from Newsletter Updates
                  </p>
                  <form onSubmit={handleManualUnsubscribe} noValidate className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      value={unsubEmail}
                      onChange={(e) => setUnsubEmail(e.target.value)}
                      placeholder="Enter your subscribed email address"
                      aria-label="Email address to unsubscribe"
                      className={inputClass}
                    />
                    <button
                      type="submit"
                      disabled={unsubBusy}
                      className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E2DACB] dark:border-[#242833] text-[#2B303D] dark:text-[#EAE5DC] hover:border-rose-500 whitespace-nowrap cursor-pointer"
                    >
                      {unsubBusy ? 'Updating...' : 'Unsubscribe'}
                    </button>
                  </form>
                  {unsubNotice && (
                    <p
                      role="status"
                      className={`text-xs ${
                        unsubNotice.type === 'success'
                          ? 'exec-gold-text'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {unsubNotice.text}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
