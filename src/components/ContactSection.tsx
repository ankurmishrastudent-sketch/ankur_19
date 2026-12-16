import {
  AlertCircle,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ContactRound,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Send,
  Share2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/translations.ts';
import type { ContactInfo } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { downloadOwnerVCard } from '../utils/vcard.ts';
import { SpamProtectionChallenge, type SpamSubmissionFields } from './SpamProtectionChallenge.tsx';

interface ContactSectionProps {
  contact: ContactInfo;
  ownerName?: string;
  headline?: string;
  institution?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  availabilityNote?: string;
}

function rememberVisitorContact(email: string, name?: string): void {
  const cleanEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return;
  try {
    sessionStorage.setItem('am_visitor_email', cleanEmail);
    localStorage.setItem('am_subscribe_choice', 'subscribed');
    if (name && name.trim()) {
      sessionStorage.setItem('am_visitor_name', name.trim());
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function ContactSection({
  contact,
  ownerName = 'Ankur Mishra',
  headline = 'BBA (Entrepreneurship)',
  institution = 'IIM Udaipur',
  kicker = "09 — Contact / Let's Connect",
  title = "Let's Connect",
  subtitle = 'Reach out for academic collaborations, student initiatives, or business conversations via message, Email, or LinkedIn.',
  availabilityNote = '',
}: ContactSectionProps) {
  const { t } = useLanguage();
  const [formTab, setFormTab] = useState<'meeting' | 'message' | 'enquiry'>('message');
  const firstName = (ownerName || 'Owner').split(' ')[0] || ownerName;
  const safeQrSlug = (ownerName || 'Portfolio').trim().replace(/[^a-zA-Z0-9]+/g, '_');

  // Contact form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string; mailtoHref?: string } | null>(null);
  const [contactReceipt, setContactReceipt] = useState<{
    senderName: string;
    senderEmail: string;
    subject: string;
    messageText: string;
    mailtoHref?: string;
  } | null>(null);

  // Job / Opportunity enquiry form state
  const [enqFullName, setEnqFullName] = useState('');
  const [enqCompany, setEnqCompany] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqType, setEnqType] = useState('Job / Internship Opportunity');
  const [enqRole, setEnqRole] = useState('');
  const [enqBudget, setEnqBudget] = useState('');
  const [enqTimeline, setEnqTimeline] = useState('');
  const [enqDescription, setEnqDescription] = useState('');
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqStatus, setEnqStatus] = useState<{ type: 'success' | 'error'; text: string; mailtoHref?: string } | null>(null);
  const [enqReceipt, setEnqReceipt] = useState<{
    senderName: string;
    senderEmail: string;
    company: string;
    opportunityType: string;
    role: string;
    messageText: string;
    mailtoHref?: string;
  } | null>(null);

  // Book a Meeting state
  const [meetName, setMeetName] = useState('');
  const [meetEmail, setMeetEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [meetingPurpose, setMeetingPurpose] = useState('');
  const [meetSubmitting, setMeetSubmitting] = useState(false);
  const [meetStatus, setMeetStatus] = useState<{ type: 'success' | 'error'; text: string; mailtoHref?: string } | null>(
    null
  );
  const [meetReceipt, setMeetReceipt] = useState<{
    senderName: string;
    senderEmail: string;
    preferredDate: string;
    preferredTime: string;
    purpose: string;
    messageText: string;
    mailtoHref?: string;
  } | null>(null);

  // Sharing & QR
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);

  // Spam protection (reCAPTCHA / human verification + honeypot) per form
  const [contactSpam, setContactSpam] = useState<SpamSubmissionFields>({});
  const [contactSpamReset, setContactSpamReset] = useState(0);
  const [enqSpam, setEnqSpam] = useState<SpamSubmissionFields>({});
  const [enqSpamReset, setEnqSpamReset] = useState(0);
  const [meetSpam, setMeetSpam] = useState<SpamSubmissionFields>({});
  const [meetSpamReset, setMeetSpamReset] = useState(0);

  useEffect(() => {
    const url = typeof window !== 'undefined' ? window.location.origin : 'https://ankurmishra.in';
    QRCode.toDataURL(url, {
      width: 240,
      margin: 2,
      color: { dark: '#0B1221', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatus({ type: 'error', text: 'Please complete all required fields.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ type: 'error', text: 'Please provide a valid email address.' });
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          ...contactSpam,
        }),
      });
      const ct = apiRes.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await apiRes.json()) as { ok?: boolean; error?: string; message?: string; emailSent?: boolean })
        : {};
      if (!apiRes.ok || !payload.ok) {
        setStatus({
          type: 'error',
          text:
            payload.error ||
            `Unable to submit right now. Please email directly at ${contact.email}.`,
        });
      } else {
        rememberVisitorContact(email, name);
        const cleanSender = name.trim();
        const cleanSenderEmail = email.trim();
        const cleanSubject = subject.trim();
        const mailtoFallback = `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(
          `Portfolio Contact: ${cleanSubject}`
        )}&body=${encodeURIComponent(`From: ${cleanSender} (${cleanSenderEmail})\n\n${message.trim()}`)}`;
        const deliveryMsg = payload.emailSent
          ? `Your message has been delivered directly to ${contact.email}.`
          : `Your message has been saved safely to ${ownerName}'s inbox dashboard.`;
        setContactReceipt({
          senderName: cleanSender,
          senderEmail: cleanSenderEmail,
          subject: cleanSubject,
          messageText: deliveryMsg,
          mailtoHref: payload.emailSent ? undefined : mailtoFallback,
        });
        setStatus({
          type: 'success',
          text: deliveryMsg,
          mailtoHref: payload.emailSent ? undefined : mailtoFallback,
        });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setStatus({
        type: 'error',
        text: `Unable to send message right now. Please email directly at ${contact.email}.`,
      });
    } finally {
      setContactSpamReset((n) => n + 1);
      setSubmitting(false);
    }
  };

  const handleMeetingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMeetStatus(null);
    if (
      !meetName.trim() ||
      !meetEmail.trim() ||
      !preferredDate.trim() ||
      !preferredTime.trim() ||
      !meetingPurpose.trim()
    ) {
      setMeetStatus({
        type: 'error',
        text: 'Please fill in Name, Email, Preferred Date, Preferred Time, and Meeting Purpose.',
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(meetEmail.trim())) {
      setMeetStatus({ type: 'error', text: 'Please provide a valid email address.' });
      return;
    }

    setMeetSubmitting(true);
    try {
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: meetName.trim(),
          email: meetEmail.trim(),
          preferredDate: preferredDate.trim(),
          preferredTime: preferredTime.trim(),
          meetingPurpose: meetingPurpose.trim(),
          ...meetSpam,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as { ok?: boolean; error?: string; message?: string; emailSent?: boolean })
        : {};
      if (!res.ok || !data.ok) {
        setMeetStatus({
          type: 'error',
          text: data.error || 'Could not submit meeting request.',
        });
      } else {
        rememberVisitorContact(meetEmail, meetName);
        const cleanMeetName = meetName.trim();
        const cleanMeetEmail = meetEmail.trim();
        const cleanDate = preferredDate.trim();
        const cleanTime = preferredTime.trim();
        const cleanPurpose = meetingPurpose.trim();
        const mailtoFallback = `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(
          `Meeting Request: ${cleanMeetName} (${cleanDate} at ${cleanTime})`
        )}&body=${encodeURIComponent(
          `Name: ${cleanMeetName}\nEmail: ${cleanMeetEmail}\nDate: ${cleanDate}\nTime: ${cleanTime}\n\nPurpose:\n${cleanPurpose}`
        )}`;
        const deliveryMsg = data.emailSent
          ? data.message || `Meeting request delivered directly to ${contact.email}.`
          : `Meeting request saved to ${ownerName}'s calendar dashboard! ${firstName} will follow up via ${cleanMeetEmail}.`;
        setMeetReceipt({
          senderName: cleanMeetName,
          senderEmail: cleanMeetEmail,
          preferredDate: cleanDate,
          preferredTime: cleanTime,
          purpose: cleanPurpose,
          messageText: deliveryMsg,
          mailtoHref: data.emailSent ? undefined : mailtoFallback,
        });
        setMeetStatus({
          type: 'success',
          text: deliveryMsg,
          mailtoHref: data.emailSent ? undefined : mailtoFallback,
        });
        setMeetName('');
        setMeetEmail('');
        setPreferredDate('');
        setPreferredTime('');
        setMeetingPurpose('');
      }
    } catch {
      setMeetStatus({ type: 'error', text: 'Network error while requesting meeting.' });
    } finally {
      setMeetSpamReset((n) => n + 1);
      setMeetSubmitting(false);
    }
  };

  const handleEnquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEnqStatus(null);
    if (!enqFullName.trim() || !enqEmail.trim() || !enqType.trim() || !enqDescription.trim()) {
      setEnqStatus({
        type: 'error',
        text: 'Please fill in Full Name, Email Address, Opportunity Type, and Details.',
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enqEmail.trim())) {
      setEnqStatus({ type: 'error', text: 'Please provide a valid email address.' });
      return;
    }

    setEnqSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: enqFullName.trim(),
          company: enqCompany.trim(),
          email: enqEmail.trim(),
          phone: enqPhone.trim(),
          enquiryType: enqType.trim(),
          serviceRequired: enqRole.trim() || enqType.trim(),
          budget: enqBudget.trim(),
          expectedDeadline: enqTimeline.trim(),
          projectDescription: enqDescription.trim(),
          ...enqSpam,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as { ok?: boolean; error?: string; message?: string; emailSent?: boolean })
        : {};
      if (!res.ok || !data.ok) {
        setEnqStatus({
          type: 'error',
          text: data.error || `Unable to submit enquiry. Please email ${contact.email}.`,
        });
      } else {
        rememberVisitorContact(enqEmail, enqFullName);
        const cleanEnqName = enqFullName.trim();
        const cleanEnqEmail = enqEmail.trim();
        const cleanCompany = enqCompany.trim();
        const cleanType = enqType.trim();
        const cleanRole = enqRole.trim() || cleanType;
        const mailtoFallback = `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(
          `${cleanType}: ${cleanRole}`
        )}&body=${encodeURIComponent(
          `Name: ${cleanEnqName}\nCompany: ${cleanCompany || 'N/A'}\nEmail: ${cleanEnqEmail}\nRole: ${cleanRole}\n\n${enqDescription.trim()}`
        )}`;
        const deliveryMsg = data.emailSent
          ? data.message || `Your opportunity details have been delivered to ${contact.email}.`
          : `Your opportunity enquiry has been recorded in ${ownerName}'s recruiter inbox.`;
        setEnqReceipt({
          senderName: cleanEnqName,
          senderEmail: cleanEnqEmail,
          company: cleanCompany,
          opportunityType: cleanType,
          role: cleanRole,
          messageText: deliveryMsg,
          mailtoHref: data.emailSent ? undefined : mailtoFallback,
        });
        setEnqStatus({
          type: 'success',
          text: deliveryMsg,
          mailtoHref: data.emailSent ? undefined : mailtoFallback,
        });
        setEnqFullName('');
        setEnqCompany('');
        setEnqEmail('');
        setEnqPhone('');
        setEnqRole('');
        setEnqBudget('');
        setEnqTimeline('');
        setEnqDescription('');
      }
    } catch {
      setEnqStatus({
        type: 'error',
        text: `Unable to submit right now. Please email ${contact.email}.`,
      });
    } finally {
      setEnqSpamReset((n) => n + 1);
      setEnqSubmitting(false);
    }
  };

  const handleSharePortfolio = async () => {
    const shareUrl = window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${ownerName} — ${headline} | ${institution}`,
          text: `Explore the personal portfolio of ${ownerName}, ${headline} at ${institution}.`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    }).catch(() => {});
  };

  const telHref = `tel:${(contact.phone || '').replace(/\s+/g, '')}`;
  const whatsappDigits = (contact.whatsappNumber || '+919651863811').replace(/\D/g, '');
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hi ${firstName}, I visited your portfolio and would like to connect.`
  )}`;

  const effectiveKicker = kicker === '11. Contact & Book a Meeting' ? t.contact.kicker : kicker;
  const effectiveTitle = title === "Let's Connect" ? t.contact.title : title;
  const effectiveSubtitle =
    subtitle ===
    'Reach out directly via Call, WhatsApp, Email, LinkedIn, or schedule a conversation using Book a Meeting.'
      ? t.contact.subtitle
      : subtitle;

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-[#243760] bg-[#F4F7FB] dark:bg-[#0B1220] text-[#0B1220] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#244B8F]';

  return (
    <section id="contact" className="cms-section-pad cms-bg-alt border-b border-[#E2DACB] dark:border-[#242833] scroll-mt-20">
      <div className="cms-container mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
          {/* Left Column: Direct Contact Actions, QR Code, Social Share & Newsletter */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div>
              {effectiveKicker && (
                <p className="text-xs font-mono-tabular text-[#9A7B3E] dark:text-[#C9A96E] mb-2">
                  {effectiveKicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] mb-4 text-balance">
                {effectiveTitle}
              </h2>
              {effectiveSubtitle && (
                <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  {effectiveSubtitle}
                </p>
              )}
              {availabilityNote && (
                <p className="text-xs sm:text-sm font-medium text-[#9A7B3E] dark:text-[#C9A96E] mb-6">
                  {availabilityNote}
                </p>
              )}

              {/* Quick Functional Action Buttons: Call Now | WhatsApp | Email Me | LinkedIn */}
              <div className="flex flex-wrap items-center gap-2.5 mb-7">
                <a
                  href={telHref}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.contact.callNow}</span>
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#C9A96E]/55 text-[#9A7B3E] dark:text-[#C9A96E] bg-[#FAF8F3] dark:bg-[#111318] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.contact.whatsapp}</span>
                </a>
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.contact.emailMe}</span>
                </a>
                <a
                  href={sanitizeUrl(contact.linkedinUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.contact.linkedin}</span>
                </a>
                {contact.githubUrl && sanitizeUrl(contact.githubUrl, '') && (
                  <a
                    href={sanitizeUrl(contact.githubUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}
                {contact.instagramUrl && sanitizeUrl(contact.instagramUrl, '') && (
                  <a
                    href={sanitizeUrl(contact.instagramUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Instagram</span>
                  </a>
                )}
              </div>

              <div className="divide-y divide-[#E2DACB] dark:divide-[#242833] border-y border-[#E2DACB] dark:border-[#242833]">
                <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
                  <span className="inline-flex items-center gap-3 text-slate-600 dark:text-slate-400 shrink-0">
                    <Clock className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    <span>{t.contact.availability}</span>
                  </span>
                  <span className="font-medium text-[#9A7B3E] dark:text-[#C9A96E] text-right">
                    {contact.availabilityHours}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
                  <span className="inline-flex items-center gap-3 text-slate-600 dark:text-slate-400 shrink-0">
                    <Mail className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    <span>{t.contact.emailLabel}</span>
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-medium text-[#0D0F14] dark:text-[#FAF8F3] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] truncate"
                    >
                      {contact.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(contact.email).then(() => {
                          setCopiedEmail(true);
                          window.setTimeout(() => setCopiedEmail(false), 2000);
                        }).catch(() => {});
                      }}
                      aria-label="Copy email address"
                      className="p-1.5 rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#666B77] dark:text-[#969BA6] cursor-pointer"
                    >
                      {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
                  <span className="inline-flex items-center gap-3 text-slate-600 dark:text-slate-400 shrink-0">
                    <MapPin className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    <span>{t.contact.locationLabel}</span>
                  </span>
                  <span className="font-medium text-[#0D0F14] dark:text-[#FAF8F3] text-right">
                    {contact.location}
                  </span>
                </div>
              </div>
            </div>

            {/* Portfolio QR Code, vCard & Share Card */}
            <div className="p-5 sm:p-6 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono-tabular text-[#9A7B3E] dark:text-[#C9A96E]">
                    {t.contact.shareSubscribe}
                  </p>
                  <h3 className="font-display text-base text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                    {t.contact.qrAndNewsletter}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      downloadOwnerVCard(
                        { fullName: ownerName, headline, institution },
                        contact
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    <ContactRound className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                    <span>{t.contact.saveVcard}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQrModal((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{showQrModal ? t.contact.hideQr : t.contact.qrCode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSharePortfolio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    {copiedShare ? <Check className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{copiedShare ? t.contact.copied : t.contact.share}</span>
                  </button>
                </div>
              </div>

              {showQrModal && qrDataUrl && (
                <div className="p-4 rounded-xl bg-[#F1ECE2] dark:bg-[#07080A] border border-[#E2DACB] dark:border-[#242833] flex items-center gap-4">
                  <img
                    src={qrDataUrl}
                    alt="Portfolio QR Code"
                    className="w-24 h-24 rounded-lg bg-white p-1 border border-slate-200 shrink-0"
                  />
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
                    <p>
                      {t.contact.scanPrefix} {ownerName}
                    </p>
                    <a
                      href={qrDataUrl}
                      download={`${safeQrSlug}_Portfolio_QR.png`}
                      className="inline-block font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                    >
                      {t.contact.downloadQr} →
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Book a Meeting & Direct Contact Form */}
          <div id="book-meeting" className="lg:col-span-7 scroll-mt-24">
            <div className="p-6 sm:p-8 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318]">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2DACB] dark:border-[#242833]">
                <div>
                  <h3 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3]">
                    {formTab === 'meeting'
                      ? t.contact.bookTabTitle
                      : formTab === 'enquiry'
                        ? 'Job & Opportunity Enquiry'
                        : t.contact.contactTabTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {formTab === 'meeting'
                      ? `${t.contact.bookSubPrefix} ${contact.email}`
                      : formTab === 'enquiry'
                        ? `Submit recruiter, internship, or collaboration details directly to ${contact.email}`
                        : `${t.contact.contactSubPrefix} ${contact.email}`}
                  </p>
                </div>

                <div className="inline-flex flex-wrap rounded-lg border border-[#E2DACB] dark:border-[#242833] p-1 bg-[#F1ECE2] dark:bg-[#07080A] gap-1">
                  <button
                    type="button"
                    onClick={() => setFormTab('meeting')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      formTab === 'meeting'
                        ? 'cms-accent-bg'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.contact.bookTabTitle}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormTab('message')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      formTab === 'message'
                        ? 'cms-accent-bg'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.contact.contactTabBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormTab('enquiry')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      formTab === 'enquiry'
                        ? 'cms-accent-bg'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Job / Opportunity</span>
                  </button>
                </div>
              </div>

              {formTab === 'enquiry' && enqReceipt ? (
                <div
                  role="status"
                  className="p-6 sm:p-8 rounded-2xl border border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] space-y-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#C9A96E]/15 border border-[#C9A96E]/40 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#9A7B3E] dark:text-[#C9A96E]">
                        Opportunity Enquiry Confirmed
                      </p>
                      <h4 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        Thank you, {enqReceipt.senderName}!
                      </h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {enqReceipt.messageText} {firstName} will review your opportunity details and get back to you at{' '}
                    <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{enqReceipt.senderEmail}</span>.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#07080A] border border-[#E2DACB] dark:border-[#242833] text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Opportunity</p>
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">{enqReceipt.opportunityType}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Role / Organisation</p>
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        {enqReceipt.role}{enqReceipt.company ? ` · ${enqReceipt.company}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEnqReceipt(null);
                        setEnqStatus(null);
                      }}
                      className="px-5 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                    >
                      Submit Another Enquiry
                    </button>
                    {enqReceipt.mailtoHref && (
                      <a
                        href={enqReceipt.mailtoHref}
                        className="text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                      >
                        Send copy via email app →
                      </a>
                    )}
                  </div>
                </div>
              ) : formTab === 'message' && contactReceipt ? (
                <div
                  role="status"
                  className="p-6 sm:p-8 rounded-2xl border border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] space-y-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#C9A96E]/15 border border-[#C9A96E]/40 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#9A7B3E] dark:text-[#C9A96E]">
                        Message Received
                      </p>
                      <h4 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        Thank you, {contactReceipt.senderName}!
                      </h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {contactReceipt.messageText} A reply will be sent to{' '}
                    <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">{contactReceipt.senderEmail}</span> shortly.
                  </p>
                  <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#07080A] border border-[#E2DACB] dark:border-[#242833] text-xs">
                    <p className="text-slate-500 dark:text-slate-400">Submitted Subject</p>
                    <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">{contactReceipt.subject}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setContactReceipt(null);
                        setStatus(null);
                      }}
                      className="px-5 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                    >
                      Send Another Message
                    </button>
                    {contactReceipt.mailtoHref && (
                      <a
                        href={contactReceipt.mailtoHref}
                        className="text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                      >
                        Send copy via email app →
                      </a>
                    )}
                  </div>
                </div>
              ) : formTab === 'meeting' && meetReceipt ? (
                <div
                  role="status"
                  className="p-6 sm:p-8 rounded-2xl border border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] space-y-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#C9A96E]/15 border border-[#C9A96E]/40 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#9A7B3E] dark:text-[#C9A96E]">
                        Booking Request Confirmed
                      </p>
                      <h4 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        Thank you, {meetReceipt.senderName}!
                      </h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {meetReceipt.messageText} We appreciate you taking time to connect with {ownerName}.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#07080A] border border-[#E2DACB] dark:border-[#242833] text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Requested Date &amp; Time</p>
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">
                        {meetReceipt.preferredDate} · {meetReceipt.preferredTime}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Confirmation Email</p>
                      <p className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5">{meetReceipt.senderEmail}</p>
                    </div>
                    <div className="sm:col-span-2 pt-2 border-t border-[#E2DACB] dark:border-[#242833]">
                      <p className="text-slate-500 dark:text-slate-400">Agenda</p>
                      <p className="text-[#0D0F14] dark:text-[#C8C3B8] mt-0.5">{meetReceipt.purpose}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMeetReceipt(null);
                        setMeetStatus(null);
                      }}
                      className="px-5 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                    >
                      Book Another Slot
                    </button>
                    {meetReceipt.mailtoHref && (
                      <a
                        href={meetReceipt.mailtoHref}
                        className="text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                      >
                        Also open in email app →
                      </a>
                    )}
                  </div>
                </div>
              ) : formTab === 'enquiry' ? (
                <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="enq-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="enq-name"
                        type="text"
                        required
                        value={enqFullName}
                        onChange={(e) => setEnqFullName(e.target.value)}
                        placeholder="Recruiter or Contact Name"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-company" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Company / Organisation
                      </label>
                      <input
                        id="enq-company"
                        type="text"
                        value={enqCompany}
                        onChange={(e) => setEnqCompany(e.target.value)}
                        placeholder="e.g. Acme Ventures"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="enq-email"
                        type="email"
                        required
                        value={enqEmail}
                        onChange={(e) => {
                          setEnqEmail(e.target.value);
                          rememberVisitorContact(e.target.value, enqFullName);
                        }}
                        placeholder="recruiter@company.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        id="enq-phone"
                        type="tel"
                        value={enqPhone}
                        onChange={(e) => setEnqPhone(e.target.value)}
                        placeholder="+91 ..."
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Opportunity Type *
                      </label>
                      <select
                        id="enq-type"
                        value={enqType}
                        onChange={(e) => setEnqType(e.target.value)}
                        className={inputClass}
                      >
                        <option value="Job / Internship Opportunity">Job / Internship Opportunity</option>
                        <option value="Project Collaboration">Project Collaboration</option>
                        <option value="Research & Strategy">Research &amp; Strategy</option>
                        <option value="Campus / Speaking Invitation">Campus / Speaking Invitation</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enq-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Role Title / Track
                      </label>
                      <input
                        id="enq-role"
                        type="text"
                        value={enqRole}
                        onChange={(e) => setEnqRole(e.target.value)}
                        placeholder="e.g. Strategy Intern / Business Analyst"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-budget" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Stipend / Compensation (Optional)
                      </label>
                      <input
                        id="enq-budget"
                        type="text"
                        value={enqBudget}
                        onChange={(e) => setEnqBudget(e.target.value)}
                        placeholder="e.g. Competitive / Unpaid / Discuss"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-timeline" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Expected Start / Timeline
                      </label>
                      <input
                        id="enq-timeline"
                        type="text"
                        value={enqTimeline}
                        onChange={(e) => setEnqTimeline(e.target.value)}
                        placeholder="e.g. Summer 2027 / Immediate"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enq-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Role Overview &amp; Opportunity Details *
                    </label>
                    <textarea
                      id="enq-desc"
                      rows={4}
                      required
                      value={enqDescription}
                      onChange={(e) => setEnqDescription(e.target.value)}
                      placeholder="Share the role, responsibilities, location, or application process..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <SpamProtectionChallenge
                    action="enquiry_submit"
                    resetSignal={enqSpamReset}
                    onChange={setEnqSpam}
                  />

                  {enqStatus && (
                    <div
                      role="alert"
                      className={`flex flex-col gap-1.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
                        enqStatus.type === 'success'
                          ? 'border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3]'
                          : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {enqStatus.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        )}
                        <span>{enqStatus.text}</span>
                      </div>
                      {enqStatus.mailtoHref && (
                        <a
                          href={enqStatus.mailtoHref}
                          className="ml-6.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] underline"
                        >
                          Also send a copy directly via your email app →
                        </a>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
                    Data Notice: Information submitted here is stored solely to review and reply to your enquiry, never sold or shared for marketing. See our{' '}
                    <a href="/privacy-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Privacy Policy
                    </a>{' '}
                    and{' '}
                    <a href="/data-retention-deletion-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Deletion Policy
                    </a>
                    .
                  </p>

                  <button
                    type="submit"
                    disabled={enqSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg cms-accent-bg hover:opacity-92 disabled:opacity-60 transition-opacity cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4" aria-hidden="true" />
                    <span>{enqSubmitting ? 'Sending Application...' : 'Submit Job / Opportunity Enquiry'}</span>
                  </button>
                </form>
              ) : formTab === 'message' ? (
                <form onSubmit={handleContactSubmit} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rohan Sharma"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.contact.emailAddress}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          rememberVisitorContact(e.target.value, name);
                        }}
                        placeholder="name@company.com"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.contact.subject}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Project discussion, collaboration, or direct inquiry"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.contact.message}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your message here..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <SpamProtectionChallenge
                    action="contact_submit"
                    resetSignal={contactSpamReset}
                    onChange={setContactSpam}
                  />

                  {status && (
                    <div
                      role="alert"
                      className={`flex flex-col gap-1.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
                        status.type === 'success'
                          ? 'border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3]'
                          : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {status.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        )}
                        <span>{status.text}</span>
                      </div>
                      {status.mailtoHref && (
                        <a
                          href={status.mailtoHref}
                          className="ml-6.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] underline"
                        >
                          Also send a copy directly via your email app →
                        </a>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
                    Data Notice: Your name, email, and message are stored privately solely to respond to you. Review our{' '}
                    <a href="/contact-communication-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Contact Policy
                    </a>{' '}
                    and{' '}
                    <a href="/privacy-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Privacy Policy
                    </a>
                    .
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg cms-accent-bg hover:opacity-92 disabled:opacity-60 transition-opacity cursor-pointer"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{submitting ? t.contact.sending : t.contact.sendMessage}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormTab('meeting')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>{t.contact.orBookMeeting}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleMeetingSubmit} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="meet-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.contact.reqName}
                      </label>
                      <input
                        id="meet-name"
                        type="text"
                        required
                        value={meetName}
                        onChange={(e) => setMeetName(e.target.value)}
                        placeholder="Your full name"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="meet-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.contact.reqEmail}
                      </label>
                      <input
                        id="meet-email"
                        type="email"
                        required
                        value={meetEmail}
                        onChange={(e) => {
                          setMeetEmail(e.target.value);
                          rememberVisitorContact(e.target.value, meetName);
                        }}
                        placeholder="you@domain.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="meet-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.contact.reqDate}
                      </label>
                      <input
                        id="meet-date"
                        type="date"
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="meet-time" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.contact.reqTime}
                      </label>
                      <input
                        id="meet-time"
                        type="text"
                        required
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        placeholder="e.g. 4:00 PM IST"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="meet-purpose" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.contact.reqPurpose}
                    </label>
                    <textarea
                      id="meet-purpose"
                      rows={4}
                      required
                      value={meetingPurpose}
                      onChange={(e) => setMeetingPurpose(e.target.value)}
                      placeholder="Briefly describe the agenda, startup idea, research discussion, or project..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <SpamProtectionChallenge
                    action="meeting_submit"
                    resetSignal={meetSpamReset}
                    onChange={setMeetSpam}
                  />

                  {meetStatus && (
                    <div
                      role="alert"
                      className={`flex flex-col gap-1.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
                        meetStatus.type === 'success'
                          ? 'border-[#C9A96E]/40 bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3]'
                          : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {meetStatus.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        )}
                        <span>{meetStatus.text}</span>
                      </div>
                      {meetStatus.mailtoHref && (
                        <a
                          href={meetStatus.mailtoHref}
                          className="ml-6.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] underline"
                        >
                          Also send a copy directly via your email app →
                        </a>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
                    Data Notice: Meeting details are used strictly to coordinate your requested conversation and can be deleted upon email request. See{' '}
                    <a href="/data-retention-deletion-policy" className="text-[#9A7B3E] dark:text-[#C9A96E] underline">
                      Data Retention &amp; Deletion Policy
                    </a>
                    .
                  </p>

                  <button
                    type="submit"
                    disabled={meetSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg cms-accent-bg hover:opacity-92 disabled:opacity-60 transition-opacity cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    <span>{meetSubmitting ? t.contact.requestingSlot : t.contact.requestMeeting}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
