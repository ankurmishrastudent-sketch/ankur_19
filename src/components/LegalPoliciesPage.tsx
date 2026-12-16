import { ArrowLeft, Calendar, Check, Cookie, FileText, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getLegalPolicies,
  POLICY_EFFECTIVE_DATE,
  POLICY_LAST_UPDATED,
  type PolicySlug,
} from '../data/legalPolicies.ts';

interface LegalPoliciesPageProps {
  activeSlug: PolicySlug | 'hub';
  ownerName: string;
  ownerEmail: string;
  onSelectSlug: (slug: PolicySlug | 'hub') => void;
  onBackHome: () => void;
  analyticsConsent: 'granted' | 'denied' | null;
  onUpdateAnalyticsConsent: (choice: 'granted' | 'denied' | null) => void;
}

export function LegalPoliciesPage({
  activeSlug,
  ownerName,
  ownerEmail,
  onSelectSlug,
  onBackHome,
  analyticsConsent,
  onUpdateAnalyticsConsent,
}: LegalPoliciesPageProps) {
  const policies = getLegalPolicies(ownerName, ownerEmail);
  const currentPolicy =
    activeSlug === 'hub' ? null : policies.find((p) => p.slug === activeSlug) || policies[0];

  const [cookieSavedNotice, setCookieSavedNotice] = useState<string>('');

  useEffect(() => {
    setCookieSavedNotice('');
  }, [activeSlug]);

  const handleConsentChange = (next: 'granted' | 'denied' | null) => {
    onUpdateAnalyticsConsent(next);
    if (next === 'granted') {
      setCookieSavedNotice('Analytics preference saved: Optional analytics accepted.');
    } else if (next === 'denied') {
      setCookieSavedNotice('Analytics preference saved: Essential storage only.');
    } else {
      setCookieSavedNotice('Stored analytics preference cleared. The consent prompt is reset.');
    }
  };

  return (
    <main className="cms-bg-primary min-h-[calc(100vh-4rem)]">
      <section className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833]">
        <div className="cms-container mx-auto px-5 sm:px-8">
          {/* Top Breadcrumb & Dates */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Portfolio</span>
            </button>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular text-[#5B606E] dark:text-[#969BA6]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                <span>Effective: {currentPolicy ? currentPolicy.effectiveDate : POLICY_EFFECTIVE_DATE}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Last Updated: {currentPolicy ? currentPolicy.lastUpdated : POLICY_LAST_UPDATED}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Sidebar Navigation across all 10 Policies */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
              <div className="p-5 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C9A96E] font-semibold">
                    Legal &amp; Policies
                  </p>
                </div>

                <nav aria-label="Legal and policy pages" className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onSelectSlug('hub')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeSlug === 'hub'
                        ? 'cms-accent-bg'
                        : 'text-[#3B404C] dark:text-[#C8C3B8] hover:bg-[#FAF8F3] dark:hover:bg-[#07080A]'
                    }`}
                  >
                    All Policies Overview (10)
                  </button>
                  {policies.map((p, idx) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => onSelectSlug(p.slug)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer ${
                        currentPolicy?.slug === p.slug
                          ? 'cms-accent-bg'
                          : 'text-[#3B404C] dark:text-[#C8C3B8] hover:bg-[#FAF8F3] dark:hover:bg-[#07080A]'
                      }`}
                    >
                      <span className="font-mono-tabular opacity-75">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{p.title}</span>
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-5 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-xs space-y-2">
                <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                  Data &amp; Deletion Enquiries
                </p>
                <p className="text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
                  For access, correction, or erasure requests under applicable Indian privacy standards:
                </p>
                <a
                  href={`mailto:${ownerEmail}?subject=${encodeURIComponent('Portfolio Privacy / Data Request')}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline break-all"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{ownerEmail}</span>
                </a>
              </div>
            </aside>

            {/* Main Policy Reader or Policies Hub */}
            <div className="lg:col-span-8">
              {activeSlug === 'hub' || !currentPolicy ? (
                <div className="space-y-6">
                  <header className="pb-6 border-b border-[#E2DACB] dark:border-[#242833]">
                    <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] exec-gold-text mb-2">
                      Transparency &amp; Governance · {ownerName}
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] mb-3">
                      Legal &amp; Website Policies
                    </h1>
                    <p className="text-sm sm:text-base text-[#454A56] dark:text-[#B4BAC5] leading-relaxed">
                      Clear, honest documentation explaining how this personal portfolio handles submitted contact messages, cookies, optional analytics, automated comment screening, intellectual property, and data deletion requests.
                    </p>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {policies.map((p, idx) => (
                      <article
                        key={p.slug}
                        className="p-5 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] flex flex-col justify-between gap-4 hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors"
                      >
                        <div>
                          <p className="font-mono-tabular text-[11px] exec-gold-text mb-1.5">
                            {String(idx + 1).padStart(2, '0')} · Updated {p.lastUpdated}
                          </p>
                          <h2 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-2">
                            {p.title}
                          </h2>
                          <p className="text-xs text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
                            {p.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectSlug(p.slug)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer self-start"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Read Full Policy</span>
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <article className="p-6 sm:p-10 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] space-y-8">
                  <header className="pb-6 border-b border-[#E2DACB] dark:border-[#242833]">
                    <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] exec-gold-text mb-2">
                      Website Policy · {ownerName}
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] mb-3">
                      {currentPolicy.title}
                    </h1>
                    <p className="text-sm sm:text-[15px] text-[#454A56] dark:text-[#B4BAC5] leading-relaxed">
                      {currentPolicy.summary}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular text-[#5B606E] dark:text-[#969BA6]">
                      <span>Effective Date: {currentPolicy.effectiveDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>Last Updated: {currentPolicy.lastUpdated}</span>
                    </div>
                  </header>

                  <div className="space-y-7">
                    {currentPolicy.blocks.map((block) => (
                      <section key={block.heading} className="space-y-3">
                        <h2 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                          {block.heading}
                        </h2>
                        {block.paragraphs.map((para, pIdx) => (
                          <p
                            key={pIdx}
                            className="text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-[1.8]"
                          >
                            {para}
                          </p>
                        ))}
                        {block.bullets && block.bullets.length > 0 && (
                          <ul className="space-y-2 pl-5 list-disc text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-relaxed marker:text-[#9A7B3E] dark:marker:text-[#C9A96E]">
                            {block.bullets.map((bullet, bIdx) => (
                              <li key={bIdx}>{bullet}</li>
                            ))}
                          </ul>
                        )}
                      </section>
                    ))}
                  </div>

                  {/* Interactive Cookie & Analytics Preference Manager inside Cookie Policy */}
                  {currentPolicy.slug === 'cookie-policy' && (
                    <section className="p-5 sm:p-6 rounded-2xl border border-[#C9A96E]/45 bg-[#FAF8F3] dark:bg-[#07080A] space-y-4">
                      <div className="flex items-start gap-3">
                        <Cookie
                          className="w-5 h-5 text-[#9A7B3E] dark:text-[#C9A96E] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <h2 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                            Manage Cookie &amp; Analytics Preferences
                          </h2>
                          <p className="text-xs text-[#5B606E] dark:text-[#969BA6] mt-1 leading-relaxed">
                            Current setting:{' '}
                            <strong className="text-[#0D0F14] dark:text-[#FAF8F3]">
                              {analyticsConsent === 'granted'
                                ? 'Analytics Accepted'
                                : analyticsConsent === 'denied'
                                  ? 'Essential Storage Only'
                                  : 'Not Yet Selected (Essential Only Active)'}
                            </strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleConsentChange('granted')}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                            analyticsConsent === 'granted'
                              ? 'cms-accent-bg'
                              : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Accept Optional Analytics</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConsentChange('denied')}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                            analyticsConsent === 'denied'
                              ? 'cms-accent-bg'
                              : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                          }`}
                        >
                          <span>Essential Only</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConsentChange(null)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#5B606E] dark:text-[#969BA6] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reset Choice</span>
                        </button>
                      </div>

                      {cookieSavedNotice && (
                        <p role="status" className="text-xs font-medium text-[#9A7B3E] dark:text-[#C9A96E]">
                          {cookieSavedNotice}
                        </p>
                      )}
                    </section>
                  )}

                  <footer className="pt-6 border-t border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B606E] dark:text-[#969BA6]">
                    <button
                      type="button"
                      onClick={() => onSelectSlug('hub')}
                      className="font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer"
                    >
                      ← View All 10 Policies
                    </button>
                    <span>
                      Questions? Contact{' '}
                      <a href={`mailto:${ownerEmail}`} className="underline text-[#0D0F14] dark:text-[#FAF8F3]">
                        {ownerEmail}
                      </a>
                    </span>
                  </footer>
                </article>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
