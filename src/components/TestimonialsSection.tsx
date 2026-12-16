import {
  AlertCircle,
  CheckCircle2,
  Flag,
  HeartHandshake,
  MessageSquarePlus,
  Quote,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { TestimonialItem } from '../types/portfolio.ts';
import { SpamProtectionChallenge, type SpamSubmissionFields } from './SpamProtectionChallenge.tsx';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
  ownerName?: string;
  kicker?: string;
  title?: string;
}

interface ReviewThankYou {
  authorName: string;
  authorRole: string;
  organization: string;
  message: string;
}

interface ModerationAppealState {
  appealToken: string;
  politeMessage: string;
  categories: string[];
}

const REPORT_REASONS = [
  'Spam or promotional link',
  'Abusive or disrespectful language',
  'Misleading or impersonated identity',
  'Off-topic or inappropriate content',
] as const;

export function TestimonialsSection({
  testimonials,
  ownerName = 'Ankur Mishra',
  kicker = '11 — Endorsements & Moderated Feedback',
  title = 'Verified Notes & Respectful Feedback',
}: TestimonialsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [thankYouReceipt, setThankYouReceipt] = useState<ReviewThankYou | null>(null);
  const [moderationNotice, setModerationNotice] = useState<ModerationAppealState | null>(null);
  const [appealReason, setAppealReason] = useState('');
  const [appealSubmitting, setAppealSubmitting] = useState(false);
  const [appealSubmittedMsg, setAppealSubmittedMsg] = useState('');
  const [spamFields, setSpamFields] = useState<SpamSubmissionFields>({});
  const [spamReset, setSpamReset] = useState(0);

  // Per-comment Report Comment state
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportResultById, setReportResultById] = useState<
    Record<string, { type: 'success' | 'error'; text: string }>
  >({});

  const approved = (testimonials || []).filter((t) => t.status === 'approved');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setModerationNotice(null);
    setAppealSubmittedMsg('');

    if (!authorName.trim() || !authorRole.trim() || !quote.trim()) {
      setStatus({ type: 'error', text: 'Please enter your name, role/title, and genuine feedback.' });
      return;
    }

    setSubmitting(true);
    try {
      const submittedName = authorName.trim();
      const submittedRole = authorRole.trim();
      const submittedOrg = organization.trim();
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: submittedName,
          authorRole: submittedRole,
          organization: submittedOrg,
          quote: quote.trim(),
          ...spamFields,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as {
            ok?: boolean;
            moderated?: boolean;
            blocked?: boolean;
            error?: string;
            message?: string;
            appealToken?: string;
            categories?: string[];
          })
        : {};

      if (res.status === 422 && data.moderated && data.appealToken) {
        setModerationNotice({
          appealToken: data.appealToken,
          politeMessage:
            data.error ||
            'Your note was held by automated safety screening. Constructive feedback is always welcome.',
          categories: Array.isArray(data.categories) ? data.categories : [],
        });
        setAppealReason('');
        return;
      }

      if (!res.ok || !data.ok) {
        setStatus({ type: 'error', text: data.error || 'Could not submit feedback right now.' });
        return;
      }

      setThankYouReceipt({
        authorName: submittedName,
        authorRole: submittedRole,
        organization: submittedOrg,
        message:
          data.message ||
          `Your review passed safety screening and awaits verification by ${ownerName} before appearing publicly.`,
      });
      setStatus(null);
      setAuthorName('');
      setAuthorRole('');
      setOrganization('');
      setQuote('');
    } catch {
      setStatus({ type: 'error', text: 'Unable to submit feedback right now.' });
    } finally {
      setSpamReset((n) => n + 1);
      setSubmitting(false);
    }
  };

  const handleAppealSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!moderationNotice) return;
    if (appealReason.trim().length < 8) {
      setStatus({
        type: 'error',
        text: 'Please provide a brief respectful explanation (at least 8 characters) for manual review.',
      });
      return;
    }

    setAppealSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/testimonials/appeal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appealToken: moderationNotice.appealToken,
          appealReason: appealReason.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStatus({
          type: 'error',
          text: data.error || 'Could not submit moderation appeal.',
        });
        return;
      }

      setAppealSubmittedMsg(
        data.message ||
          `Your appeal has been queued for manual review by ${ownerName}.`
      );
      setModerationNotice(null);
      setAuthorName('');
      setAuthorRole('');
      setOrganization('');
      setQuote('');
    } catch {
      setStatus({ type: 'error', text: 'Network error while submitting appeal.' });
    } finally {
      setAppealSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: FormEvent, testimonialId: string) => {
    e.preventDefault();
    setReportSubmitting(true);
    try {
      const res = await fetch(`/api/testimonials/${encodeURIComponent(testimonialId)}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
          ...spamFields,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setReportResultById((prev) => ({
          ...prev,
          [testimonialId]: {
            type: 'error',
            text: data.error || 'Unable to submit report right now.',
          },
        }));
      } else {
        setReportResultById((prev) => ({
          ...prev,
          [testimonialId]: {
            type: 'success',
            text: data.message || 'Thank you. Flagged for owner review.',
          },
        }));
        setReportingId(null);
        setReportDetails('');
      }
    } catch {
      setReportResultById((prev) => ({
        ...prev,
        [testimonialId]: {
          type: 'error',
          text: 'Network error while submitting report.',
        },
      }));
    } finally {
      setReportSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#8E93A1] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]';

  return (
    <section
      id="testimonials"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            {kicker && (
              <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                {kicker}
              </p>
            )}
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
              {title}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#646978] dark:text-[#A4A8B4] max-w-2xl">
              Authentic reviews and respectful constructive feedback from mentors, peers, and collaborators. Protected by multilingual safety screening, owner verification, and community reporting.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setStatus(null);
              setThankYouReceipt(null);
              setModerationNotice(null);
              setAppealSubmittedMsg('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer self-start sm:self-auto"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
            <span>{showForm ? 'Close Feedback Form' : 'Write a Review / Feedback'}</span>
          </button>
        </div>

        {showForm && (
          <div className="mb-10 max-w-2xl">
            {appealSubmittedMsg ? (
              <div
                role="status"
                className="p-6 sm:p-7 rounded-2xl border border-[#C9A96E]/45 exec-glass space-y-4 shadow-sm"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/40 flex items-center justify-center shrink-0">
                    <Scale className="w-5 h-5 exec-gold-text" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                      Moderation Appeal Submitted
                    </p>
                    <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                      Queued for Manual Review
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                  {appealSubmittedMsg}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAppealSubmittedMsg('');
                    setShowForm(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : thankYouReceipt ? (
              <div
                role="status"
                className="p-6 sm:p-7 rounded-2xl border border-[#C9A96E]/45 exec-glass space-y-4 shadow-sm"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/35 flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5 exec-gold-text" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-wider exec-gold-text">
                      Safety Check Passed
                    </p>
                    <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                      Thank you, {thankYouReceipt.authorName}!
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] leading-relaxed">
                  {thankYouReceipt.message}
                </p>
                <div className="p-3.5 rounded-xl bg-[#FAF8F3] dark:bg-[#07080A] border border-[#E2DACB] dark:border-[#242833] text-xs text-[#646978] dark:text-[#A4A8B4]">
                  Recorded under: <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{thankYouReceipt.authorRole}</span>
                  {thankYouReceipt.organization ? ` · ${thankYouReceipt.organization}` : ''}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setThankYouReceipt(null)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                  >
                    Submit Another Review
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setThankYouReceipt(null);
                      setShowForm(false);
                    }}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#4A4E5D] dark:text-[#C5C0B6] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : moderationNotice ? (
              <div
                role="alert"
                className="p-6 sm:p-7 rounded-2xl border border-amber-500/40 bg-amber-50/70 dark:bg-[#111318] space-y-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-[#C9A96E]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-wider text-amber-700 dark:text-[#C9A96E]">
                      Automated Comment Moderation Notice
                    </p>
                    <h3 className="font-display text-lg font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                      Held Before Publication
                    </h3>
                  </div>
                </div>

                <p className="text-sm text-[#2B303D] dark:text-[#EAE5DC] leading-relaxed">
                  {moderationNotice.politeMessage}
                </p>

                {moderationNotice.categories.length > 0 && (
                  <p className="text-xs font-mono-tabular text-[#646978] dark:text-[#A4A8B4]">
                    Flagged Signals: {moderationNotice.categories.join(' · ')}
                  </p>
                )}

                <form onSubmit={handleAppealSubmit} className="pt-3 border-t border-amber-500/25 space-y-3">
                  <label
                    htmlFor="moderation-appeal-reason"
                    className="block text-xs font-medium text-[#0D0F14] dark:text-[#FAF8F3]"
                  >
                    Believe this was flagged unfairly? Submit a brief appeal for manual review by {ownerName}:
                  </label>
                  <textarea
                    id="moderation-appeal-reason"
                    rows={2}
                    required
                    value={appealReason}
                    onChange={(e) => setAppealReason(e.target.value)}
                    placeholder="Explain the context politely so the owner can review your comment..."
                    className={inputClass}
                  />
                  {status && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{status.text}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={appealSubmitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer disabled:opacity-60"
                    >
                      <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{appealSubmitting ? 'Submitting Appeal...' : 'Appeal Moderation Decision'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModerationNotice(null);
                        setStatus(null);
                      }}
                      className="px-4 py-2 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#4A4E5D] dark:text-[#C5C0B6] cursor-pointer"
                    >
                      Edit Comment
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="p-6 rounded-2xl border border-[#E2DACB] dark:border-[#242833] exec-glass space-y-4"
              >
                <div className="flex items-start gap-2 text-xs text-[#646978] dark:text-[#A4A8B4]">
                  <ShieldCheck className="w-4 h-4 exec-gold-text shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Respectful feedback and constructive criticism are welcome. Comments pass automated English/Hindi/Hinglish anti-abuse screening and owner approval before publishing. Read our{' '}
                    <a href="/ai-assistant-disclaimer" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      AI &amp; Automated Systems Disclaimer
                    </a>{' '}
                    and{' '}
                    <a href="/privacy-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Privacy Policy
                    </a>
                    .
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Your Full Name *"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Role / Title *"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="Organisation / Institute"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder={`Share your genuine experience or constructive feedback for ${ownerName} *`}
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  className={inputClass}
                />
                <SpamProtectionChallenge
                  action="testimonial_submit"
                  resetSignal={spamReset}
                  onChange={setSpamFields}
                />
                {status && (
                  <div
                    role="alert"
                    className={`flex items-start gap-2 p-3 rounded-xl border text-xs ${
                      status.type === 'success'
                        ? 'border-[#C9A96E]/45 bg-[#F1ECE2] dark:bg-[#191C24] text-[#0D0F14] dark:text-[#FAF8F3]'
                        : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    {status.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 exec-gold-text" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    )}
                    <span>{status.text}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Screening & Submitting...' : 'Submit Feedback for Review'}
                </button>
              </form>
            )}
          </div>
        )}

        {approved.length === 0 ? (
          <div className="p-8 sm:p-10 rounded-2xl border border-[#E2DACB] dark:border-[#242833] exec-glass text-center">
            <Quote className="w-6 h-6 exec-gold-text mx-auto mb-2.5" aria-hidden="true" />
            <p className="text-sm text-[#4A4E5D] dark:text-[#C5C0B6] max-w-lg mx-auto leading-relaxed">
              Verified collaborator, mentor, and peer endorsements appear here once reviewed and approved. Worked or studied with {ownerName}? Use &ldquo;Write a Review / Feedback&rdquo; above to share genuine feedback.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {approved.map((item) => {
              const isReporting = reportingId === item.id;
              const repResult = reportResultById[item.id];
              return (
                <blockquote
                  key={item.id}
                  className="p-6 rounded-2xl border border-[#E2DACB] dark:border-[#242833] exec-glass flex flex-col justify-between gap-4 hover:border-[#C9A96E]/55 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#C9A96E]" aria-label="Verified endorsement">
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setReportingId(isReporting ? null : item.id);
                          setReportReason(REPORT_REASONS[0]);
                          setReportDetails('');
                        }}
                        aria-label={`Report comment by ${item.authorName}`}
                        title="Report this comment"
                        className="inline-flex items-center gap-1 text-[11px] text-[#7A7E8B] dark:text-[#8E93A1] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3 h-3" aria-hidden="true" />
                        <span>Report</span>
                      </button>
                    </div>

                    <p className="font-editorial text-base text-[#0D0F14] dark:text-[#FAF8F3] leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>

                  {isReporting && (
                    <form
                      onSubmit={(e) => handleReportSubmit(e, item.id)}
                      className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] space-y-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                        Flag Comment for Review
                      </p>
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3]"
                      >
                        {REPORT_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder="Optional context..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={reportSubmitting}
                          className="px-3 py-1.5 rounded-lg cms-accent-bg font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {reportSubmitting ? 'Sending...' : 'Submit Report'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportingId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#646978] dark:text-[#A4A8B4] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {repResult && (
                    <p
                      role="status"
                      className={`text-[11px] ${
                        repResult.type === 'success'
                          ? 'exec-gold-text'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {repResult.text}
                    </p>
                  )}

                  <footer className="pt-3 border-t border-[#E2DACB] dark:border-[#242833] text-xs">
                    <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{item.authorName}</p>
                    <p className="text-[#646978] dark:text-[#A4A8B4] mt-0.5">
                      {item.authorRole}
                      {item.organization ? ` · ${item.organization}` : ''}
                    </p>
                  </footer>
                </blockquote>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
