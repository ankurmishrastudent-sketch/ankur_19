import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderGit2,
  History,
  LogOut,
  Mail,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  EmailHistoryItem,
  EmailSystemStatus,
  NewsletterCampaignItem,
  NewsletterCategory,
  NewsletterSubscriber,
  PortfolioData,
} from '../types/portfolio.ts';
import {
  clearGmailAccessToken,
  getGmailAccessToken,
  GmailAuthError,
  googleSignInForGmail,
  initGmailAuth,
  logoutGmailAuth,
} from '../utils/gmailAuth.ts';

interface NewsletterManagementPanelProps {
  ownerEmail: string;
  portfolio: PortfolioData;
  getAuthHeaders: (extra?: Record<string, string>) => Record<string, string>;
  onUnauthorized: () => void;
  subscribers: NewsletterSubscriber[];
  onSubscribersChange: (next: NewsletterSubscriber[]) => void;
  campaigns: NewsletterCampaignItem[];
  onCampaignsChange: (next: NewsletterCampaignItem[]) => void;
  emailHistory: EmailHistoryItem[];
  onEmailHistoryChange: (next: EmailHistoryItem[]) => void;
  emailStatus: EmailSystemStatus | null;
  onRefreshStatus: () => void;
}

type NewsletterSubTab = 'subscribers' | 'compose' | 'history' | 'setup';

function formatDateTime(raw?: string): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvField(val: string): string {
  const safe = String(val || '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const CATEGORY_BADGES: Record<NewsletterCategory, string> = {
  custom: 'Custom Announcement',
  project: 'New Project',
  certificate: 'Certificate / Course',
  achievement: 'Achievement / Milestone',
  portfolio_update: 'Portfolio Update',
};

export function NewsletterManagementPanel({
  ownerEmail,
  portfolio,
  getAuthHeaders,
  onUnauthorized,
  subscribers,
  onSubscribersChange,
  campaigns,
  onCampaignsChange,
  emailHistory,
  onEmailHistoryChange,
  emailStatus,
  onRefreshStatus,
}: NewsletterManagementPanelProps) {
  const authorizedSender = emailStatus?.ownerEmail || ownerEmail || 'ankurmishrastudent@gmail.com';
  const ownerName = portfolio.profile.fullName || 'Ankur Mishra';

  const [subTab, setSubTab] = useState<NewsletterSubTab>('subscribers');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Connected Gmail OAuth state (reuses authorized owner Gmail session if user prefers Gmail API)
  const [gmailUserEmail, setGmailUserEmail] = useState('');
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailConnecting, setGmailConnecting] = useState(false);

  // Subscribers list controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'subscribed' | 'unsubscribed'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Compose Newsletter state
  const [category, setCategory] = useState<NewsletterCategory>('custom');
  const [recipientMode, setRecipientMode] = useState<'all' | 'selected'>('all');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [confirmBulkModalOpen, setConfirmBulkModalOpen] = useState(false);
  const [sendingBulk, setSendingBulk] = useState(false);

  // Campaign detail preview
  const [expandedCampaignId, setExpandedCampaignId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = initGmailAuth(
      (user) => {
        setGmailUserEmail(user.email || '');
        setGmailConnected(Boolean(getGmailAccessToken()));
      },
      (user) => {
        setGmailUserEmail(user?.email || '');
        setGmailConnected(false);
      }
    );
    return () => unsub();
  }, []);

  const activeConsentedSubscribers = useMemo(
    () => subscribers.filter((s) => s.status === 'subscribed' && s.consent === true),
    [subscribers]
  );

  const unsubscribedCount = useMemo(
    () => subscribers.filter((s) => s.status === 'unsubscribed').length,
    [subscribers]
  );

  const selectedActiveSubscribers = useMemo(() => {
    const idSet = new Set(selectedIds);
    return activeConsentedSubscribers.filter((s) => idSet.has(s.id));
  }, [activeConsentedSubscribers, selectedIds]);

  const targetSubscribers =
    recipientMode === 'selected' ? selectedActiveSubscribers : activeConsentedSubscribers;

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.email.toLowerCase().includes(q) ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.source || '').toLowerCase().includes(q)
      );
    });
  }, [subscribers, searchQuery, statusFilter]);

  const welcomeHistory = useMemo(
    () => emailHistory.filter((item) => item.sourceType === 'newsletter_welcome'),
    [emailHistory]
  );

  const activeProviderLabel = emailStatus?.brevoConfigured
    ? `Brevo API (${emailStatus.brevoSenderEmail})`
    : gmailConnected
      ? `Gmail OAuth (${gmailUserEmail || authorizedSender})`
      : emailStatus?.smtpConfigured
        ? `Gmail SMTP (${emailStatus.smtpUserMasked})`
        : emailStatus?.resendConfigured
          ? 'Resend API'
          : 'Not Configured Yet';

  const hasAnySenderReady = Boolean(
    emailStatus?.brevoConfigured ||
      gmailConnected ||
      emailStatus?.smtpConfigured ||
      emailStatus?.resendConfigured
  );

  const handleRefreshAll = async () => {
    setRefreshing(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/newsletter', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          subscribers?: NewsletterSubscriber[];
          campaigns?: NewsletterCampaignItem[];
        };
        if (Array.isArray(data.subscribers)) onSubscribersChange(data.subscribers);
        if (Array.isArray(data.campaigns)) onCampaignsChange(data.campaigns);
      }
      onRefreshStatus();
    } catch {
      setNotice({ type: 'error', text: 'Could not refresh newsletter data.' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleConnectGmail = async () => {
    setGmailConnecting(true);
    setNotice(null);
    try {
      const result = await googleSignInForGmail(authorizedSender);
      const signedEmail = (result.email || '').toLowerCase();
      setGmailUserEmail(signedEmail || authorizedSender);
      if (signedEmail && signedEmail !== authorizedSender.toLowerCase()) {
        await logoutGmailAuth();
        setGmailConnected(false);
        setNotice({
          type: 'error',
          text: `Please sign in using ${authorizedSender} (signed in as ${signedEmail}).`,
        });
        return;
      }
      setGmailConnected(true);
      setNotice({
        type: 'success',
        text: `Connected ${signedEmail || authorizedSender} via Google OAuth for sending newsletters.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof GmailAuthError || err instanceof Error
            ? err.message
            : 'Unable to connect Google Gmail.',
      });
    } finally {
      setGmailConnecting(false);
    }
  };

  const handleToggleSelectSubscriber = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllActive = () => {
    setSelectedIds(activeConsentedSubscribers.map((s) => s.id));
  };

  const handleToggleStatus = async (sub: NewsletterSubscriber) => {
    const nextStatus = sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed';
    setUpdatingId(sub.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/newsletter/${encodeURIComponent(sub.id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        subscriber?: NewsletterSubscriber;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.subscriber) {
        setNotice({ type: 'error', text: data.error || 'Could not update subscriber status.' });
        return;
      }
      onSubscribersChange(
        subscribers.map((item) => (item.id === sub.id ? data.subscriber! : item))
      );
      if (nextStatus === 'unsubscribed') {
        setSelectedIds((prev) => prev.filter((id) => id !== sub.id));
      }
      setNotice({
        type: 'success',
        text: `${sub.email} marked as ${nextStatus}.`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Network error updating subscriber status.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    setUpdatingId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/newsletter/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setNotice({ type: 'error', text: 'Could not delete subscriber.' });
        return;
      }
      onSubscribersChange(subscribers.filter((s) => s.id !== id));
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      setConfirmDeleteId(null);
      setNotice({ type: 'success', text: 'Subscriber deleted cleanly.' });
    } catch {
      setNotice({ type: 'error', text: 'Network error while deleting subscriber.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Email',
      'Name',
      'Status',
      'Consent Confirmed',
      'Consent Timestamp',
      'Source',
      'Welcome Email Sent',
      'Subscribed At',
    ];
    const rows = subscribers.map((s) =>
      [
        s.email,
        s.name || '',
        s.status,
        s.consent ? 'Yes' : 'No',
        s.consentAt || s.createdAt,
        s.source || 'homepage',
        s.welcomeSent ? 'Yes' : 'No',
        s.createdAt,
      ]
        .map(escapeCsvField)
        .join(',')
    );
    const csv = [headers.map(escapeCsvField).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ankur_Mishra_Subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const applyAnnouncementTemplate = (type: NewsletterCategory) => {
    setCategory(type);
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://ankur-mishra-portfolio.ai.studio';

    if (type === 'project') {
      const latestProject = portfolio.projects?.[0];
      if (latestProject) {
        setSubject(`New Project Update: ${latestProject.title}`);
        setBody(
          [
            `Hi there,`,
            '',
            `I wanted to share a new project update from my portfolio:`,
            '',
            `Project: ${latestProject.title} (${latestProject.category})`,
            latestProject.status ? `Status: ${latestProject.status}` : '',
            latestProject.description,
            latestProject.outcomes ? `\nHighlights / Learnings: ${latestProject.outcomes}` : '',
            '',
            `Explore the full details on my portfolio: ${origin}/#projects`,
            '',
            `Warm regards,`,
            ownerName,
          ]
            .filter((line) => line !== undefined)
            .join('\n')
        );
      } else {
        setSubject(`New Project & Work-in-Progress Update — ${ownerName}`);
        setBody(
          [
            `Hi there,`,
            '',
            `I am excited to share a new project update on my portfolio website.`,
            '',
            `[Add your project name, focus area, and key learnings here]`,
            '',
            `View my projects section here: ${origin}/#projects`,
            '',
            `Warm regards,`,
            ownerName,
          ].join('\n')
        );
      }
      return;
    }

    if (type === 'certificate') {
      const courseItem = (portfolio.journey || []).find(
        (j) =>
          j.category === 'Courses & Learning' ||
          /harvard|managementor|course/i.test(`${j.title} ${j.organization}`)
      );
      setSubject(
        courseItem
          ? `Learning & Credential Update: ${courseItem.title}`
          : `New Course & Certificate Update — ${ownerName}`
      );
      setBody(
        [
          `Hi there,`,
          '',
          courseItem
            ? `I recently shared a learning update on my portfolio:\n\nCourse / Credential: ${courseItem.title}\nOrganization: ${courseItem.organization}\nDetails: ${courseItem.description}`
            : `I have added a new learning & credential update on my LinkedIn and portfolio.`,
          '',
          `View all verified credentials on LinkedIn: ${portfolio.contact.linkedinUrl}`,
          `Explore my Learning Journey: ${origin}/#journey`,
          '',
          `Best regards,`,
          ownerName,
        ].join('\n')
      );
      return;
    }

    if (type === 'achievement') {
      const milestone = portfolio.journey?.[0];
      setSubject(
        milestone
          ? `Portfolio Milestone: ${milestone.title}`
          : `New Milestone & Update — ${ownerName}`
      );
      setBody(
        [
          `Hi there,`,
          '',
          milestone
            ? `Sharing a recent learning milestone from my journey:\n\n${milestone.title} (${milestone.period})\n${milestone.description}`
            : `I wanted to share a new milestone from my BBA (Entrepreneurship) journey at IIM Udaipur.`,
          '',
          `Read more on my portfolio: ${origin}/#journey`,
          '',
          `Thank you for staying connected,`,
          ownerName,
        ].join('\n')
      );
      return;
    }

    if (type === 'portfolio_update') {
      const latestPost = (portfolio.blogPosts || []).find((b) => b.published);
      setSubject(
        latestPost
          ? `New Article & Portfolio Update: ${latestPost.title}`
          : `Fresh Updates on ${ownerName}’s Portfolio`
      );
      setBody(
        [
          `Hi there,`,
          '',
          latestPost
            ? `I just published a new piece on Blog & Insights:\n\n"${latestPost.title}" (${latestPost.category})\n${latestPost.excerpt}\n\nRead full article: ${origin}/#blog`
            : `I have updated my portfolio with new learning notes, skills, and insights from my ongoing studies at IIM Udaipur.`,
          '',
          `Visit portfolio: ${origin}`,
          '',
          `Best,`,
          ownerName,
        ].join('\n')
      );
      return;
    }

    setSubject('');
    setBody('');
  };

  const handleOpenConfirmModal = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!subject.trim()) {
      setNotice({ type: 'error', text: 'Please enter a newsletter subject line.' });
      return;
    }
    if (!body.trim()) {
      setNotice({ type: 'error', text: 'Please enter the newsletter message content.' });
      return;
    }
    if (targetSubscribers.length === 0) {
      setNotice({
        type: 'error',
        text:
          recipientMode === 'selected'
            ? 'Select at least one active, consented subscriber first.'
            : 'There are no active, consented subscribers to send to yet.',
      });
      return;
    }
    setConfirmBulkModalOpen(true);
  };

  const handleConfirmedSendNewsletter = async () => {
    setSendingBulk(true);
    setNotice(null);
    const token = getGmailAccessToken();
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          ...(token ? { 'X-Gmail-Access-Token': token } : {}),
        }),
        body: JSON.stringify({
          subject: subject.trim(),
          body: body.trim(),
          category,
          recipientMode,
          selectedIds: recipientMode === 'selected' ? selectedActiveSubscribers.map((s) => s.id) : [],
          confirmed: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        campaign?: NewsletterCampaignItem;
        historyEntry?: EmailHistoryItem;
        errorCode?: string;
        error?: string;
        message?: string;
      };

      if (
        res.status === 401 &&
        data.errorCode !== 'GMAIL_AUTH_REQUIRED' &&
        data.errorCode !== 'GMAIL_ACCOUNT_MISMATCH'
      ) {
        onUnauthorized();
        return;
      }

      if (
        data.errorCode === 'GMAIL_AUTH_REQUIRED' ||
        data.errorCode === 'GMAIL_ACCOUNT_MISMATCH'
      ) {
        clearGmailAccessToken();
        setGmailConnected(false);
      }

      if (data.campaign) {
        onCampaignsChange([data.campaign, ...campaigns]);
      }
      if (data.historyEntry) {
        onEmailHistoryChange([data.historyEntry, ...emailHistory]);
      }

      if (!res.ok || !data.ok) {
        setNotice({
          type: 'error',
          text: data.error || 'Could not send newsletter campaign.',
        });
        setConfirmBulkModalOpen(false);
        return;
      }

      setConfirmBulkModalOpen(false);
      setNotice({
        type: 'success',
        text: data.message || 'Newsletter campaign sent successfully.',
      });
      setSubject('');
      setBody('');
      setSubTab('history');
    } catch {
      setNotice({ type: 'error', text: 'Network error while sending newsletter.' });
      setConfirmBulkModalOpen(false);
    } finally {
      setSendingBulk(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#1E2430] bg-white dark:bg-[#0D1017] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]';
  const cardClass =
    'p-5 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]';

  return (
    <div className="space-y-6">
      {/* Header & Authorized Sender Bar */}
      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <h2 className="font-display text-lg text-slate-950 dark:text-white">
                Newsletter &amp; Subscriber Management
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Authorized sender:{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {authorizedSender}
              </span>{' '}
              · Active delivery:{' '}
              <span
                className={`font-medium ${
                  hasAnySenderReady
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {activeProviderLabel}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {gmailConnected ? (
              <button
                type="button"
                onClick={() => {
                  logoutGmailAuth();
                  setGmailConnected(false);
                  setGmailUserEmail('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect Gmail</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleConnectGmail()}
                disabled={gmailConnecting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-600/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{gmailConnecting ? 'Connecting...' : 'Connect Owner Gmail'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Active Consented</p>
            <p className="font-display text-xl text-blue-700 dark:text-blue-400 mt-0.5">
              {activeConsentedSubscribers.length}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Unsubscribed</p>
            <p className="font-display text-xl text-slate-700 dark:text-slate-300 mt-0.5">
              {unsubscribedCount}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Newsletters Sent</p>
            <p className="font-display text-xl text-slate-900 dark:text-white mt-0.5">
              {campaigns.length}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Brevo Service</p>
            <p className="font-display text-sm font-semibold mt-1 text-slate-800 dark:text-slate-200">
              {emailStatus?.brevoConfigured ? 'Brevo API Connected' : 'Setup Available'}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
            notice.type === 'success'
              ? 'border-blue-500/35 bg-blue-50/70 dark:bg-blue-950/40 text-[#0B1221] dark:text-blue-100'
              : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'subscribers', label: `Subscribers (${subscribers.length})`, icon: Users },
            { id: 'compose', label: 'Compose & Announce', icon: Send },
            { id: 'history', label: `Sent History (${campaigns.length})`, icon: History },
            { id: 'setup', label: 'Brevo & Sender Setup', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                  : 'bg-white dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBSCRIBERS TAB */}
      {subTab === 'subscribers' && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search email or name..."
                  className={`${inputClass} pl-8`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'subscribed' | 'unsubscribed')
                }
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#1E2430] bg-white dark:bg-[#0D1017] text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="subscribed">Subscribed Only</option>
                <option value="unsubscribed">Unsubscribed Only</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeConsentedSubscribers.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleSelectAllActive}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Select All Active ({activeConsentedSubscribers.length})
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-500 cursor-pointer"
                    >
                      Clear ({selectedIds.length})
                    </button>
                  )}
                </>
              )}

              {selectedActiveSubscribers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecipientMode('selected');
                    setSubTab('compose');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Compose for Selected ({selectedActiveSubscribers.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={subscribers.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {filteredSubscribers.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No newsletter subscribers match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E2430]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#0D1017] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-[#1E2430]">
                  <tr>
                    <th className="p-3 w-10">Select</th>
                    <th className="p-3">Subscriber</th>
                    <th className="p-3">Status &amp; Consent</th>
                    <th className="p-3">Welcome Email</th>
                    <th className="p-3">Source &amp; Joined</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#1E2430]">
                  {filteredSubscribers.map((sub) => {
                    const eligible = sub.status === 'subscribed' && sub.consent === true;
                    const checked = selectedIds.includes(sub.id);
                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/60 dark:hover:bg-[#0D1017]/50">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            disabled={!eligible}
                            checked={checked}
                            onChange={() => handleToggleSelectSubscriber(sub.id)}
                            aria-label={`Select ${sub.email}`}
                            className="rounded border-slate-300 dark:border-slate-700 text-blue-600 cursor-pointer disabled:opacity-40"
                          />
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{sub.email}</p>
                          {sub.name && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">{sub.name}</p>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                                sub.status === 'subscribed'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {sub.status === 'subscribed' ? (
                                <UserCheck className="w-3 h-3" />
                              ) : (
                                <UserMinus className="w-3 h-3" />
                              )}
                              <span>{sub.status === 'subscribed' ? 'Subscribed' : 'Unsubscribed'}</span>
                            </span>
                            {sub.consent && (
                              <span
                                title={`Consent confirmed: ${formatDateTime(sub.consentAt)}`}
                                className="inline-flex items-center gap-1 text-[11px] text-blue-700 dark:text-blue-400"
                              >
                                <ShieldCheck className="w-3 h-3" /> Consent
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400">
                          {sub.welcomeSent === true ? (
                            <span className="text-emerald-700 dark:text-emerald-400">
                              Sent ({sub.welcomeProvider || 'email'})
                            </span>
                          ) : sub.welcomeSent === false ? (
                            <span className="text-amber-600 dark:text-amber-400">Pending provider</span>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-500 dark:text-slate-400">
                          <div className="capitalize">{(sub.source || 'homepage').replace('_', ' ')}</div>
                          <div className="text-[11px]">{formatDateTime(sub.createdAt)}</div>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={updatingId === sub.id}
                              onClick={() => void handleToggleStatus(sub)}
                              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 hover:border-blue-600 cursor-pointer"
                            >
                              {sub.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}
                            </button>

                            {confirmDeleteId === sub.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteSubscriber(sub.id)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded-md bg-rose-600 text-white cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-[#232A38] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(sub.id)}
                                aria-label={`Delete ${sub.email}`}
                                className="p-1.5 rounded-md border border-slate-200 dark:border-[#232A38] text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* COMPOSE & ANNOUNCE TAB */}
      {subTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className={`${cardClass} space-y-3`}>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <span>Quick Announcement Templates</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pre-fill drafts directly from your published portfolio entries or start custom.
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => applyAnnouncementTemplate('project')}
                  className="w-full flex items-center gap-2.5 p-2.5 text-left text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1E2430] hover:border-blue-600 transition-colors cursor-pointer"
                >
                  <FolderGit2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-slate-900 dark:text-white">Notify: New Project</p>
                    <p className="text-[11px] text-slate-500">Uses latest project entry</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyAnnouncementTemplate('certificate')}
                  className="w-full flex items-center gap-2.5 p-2.5 text-left text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1E2430] hover:border-blue-600 transition-colors cursor-pointer"
                >
                  <Award className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-slate-900 dark:text-white">Notify: Certificate / Course</p>
                    <p className="text-[11px] text-slate-500">Harvard ManageMentor &amp; LinkedIn</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyAnnouncementTemplate('achievement')}
                  className="w-full flex items-center gap-2.5 p-2.5 text-left text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1E2430] hover:border-blue-600 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-slate-900 dark:text-white">Notify: Achievement / Milestone</p>
                    <p className="text-[11px] text-slate-500">Pulls from My Learning Journey</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => applyAnnouncementTemplate('portfolio_update')}
                  className="w-full flex items-center gap-2.5 p-2.5 text-left text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1E2430] hover:border-blue-600 transition-colors cursor-pointer"
                >
                  <Megaphone className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-slate-900 dark:text-white">Notify: Portfolio / Blog Update</p>
                    <p className="text-[11px] text-slate-500">Highlights published articles</p>
                  </div>
                </button>
              </div>
            </div>

            <div className={`${cardClass} space-y-2 text-xs text-slate-600 dark:text-slate-400`}>
              <p className="font-semibold text-slate-900 dark:text-white">Consent &amp; Unsubscribe</p>
              <p>
                Only subscribers marked <strong>Subscribed</strong> with recorded consent are
                eligible to receive campaigns. Unsubscribed addresses are automatically skipped.
              </p>
              <p>
                Every outgoing email appends a personalized one-click unsubscribe link pointing back
                to your portfolio.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <form onSubmit={handleOpenConfirmModal} className={`${cardClass} space-y-4`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    recipientMode === 'all'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-[#1E2430]'
                  }`}
                >
                  <input
                    type="radio"
                    name="recipientMode"
                    checked={recipientMode === 'all'}
                    onChange={() => setRecipientMode('all')}
                    className="mt-0.5"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      All Consented Subscribers ({activeConsentedSubscribers.length})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Sends individually to every active subscriber
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    recipientMode === 'selected'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-[#1E2430]'
                  }`}
                >
                  <input
                    type="radio"
                    name="recipientMode"
                    checked={recipientMode === 'selected'}
                    onChange={() => setRecipientMode('selected')}
                    className="mt-0.5"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Selected Subscribers ({selectedActiveSubscribers.length})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Pick specific subscribers in the Subscribers tab
                    </p>
                  </div>
                </label>
              </div>

              {recipientMode === 'selected' && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2430] text-xs">
                  {selectedActiveSubscribers.length === 0 ? (
                    <div className="flex items-center justify-between gap-2 text-amber-700 dark:text-amber-400">
                      <span>No active subscribers selected yet.</span>
                      <button
                        type="button"
                        onClick={() => setSubTab('subscribers')}
                        className="font-semibold underline cursor-pointer"
                      >
                        Select Subscribers →
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-500 mr-1">Selected:</span>
                      {selectedActiveSubscribers.map((s) => (
                        <span
                          key={s.id}
                          className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300 text-[11px]"
                        >
                          {s.email}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Update Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as NewsletterCategory)}
                    className={inputClass}
                  >
                    <option value="custom">Custom Announcement</option>
                    <option value="project">New Project</option>
                    <option value="certificate">Certificate / Course</option>
                    <option value="achievement">Achievement / Milestone</option>
                    <option value="portfolio_update">Portfolio Update</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Newsletter Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. New Project & Learning Update from Ankur Mishra"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Message Content *
                </label>
                <textarea
                  rows={10}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your newsletter announcement here... An automatic unsubscribe link will be included in the footer."
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  From: <span className="font-medium">{authorizedSender}</span> · Targets:{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {targetSubscribers.length}
                  </span>{' '}
                  consented subscriber{targetSubscribers.length === 1 ? '' : 's'}
                </p>
                <button
                  type="submit"
                  disabled={!hasAnySenderReady}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review &amp; Send Newsletter</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SENT HISTORY TAB */}
      {subTab === 'history' && (
        <div className="space-y-6">
          <div className={`${cardClass} space-y-4`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base text-slate-900 dark:text-white">
                Newsletter Campaign History ({campaigns.length})
              </h3>
            </div>

            {campaigns.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No newsletters have been sent yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1E2430] rounded-xl border border-slate-200 dark:border-[#1E2430]">
                {campaigns.map((cmp) => {
                  const expanded = expandedCampaignId === cmp.id;
                  return (
                    <div key={cmp.id} className="p-4 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-blue-500/10 text-blue-700 dark:text-blue-300">
                              {CATEGORY_BADGES[cmp.category] || 'Update'}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                                cmp.status === 'sent'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : cmp.status === 'partial'
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {cmp.sentCount}/{cmp.targetCount} Delivered ({cmp.status})
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono-tabular">
                              via {cmp.provider}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {cmp.subject}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateTime(cmp.createdAt)} · Sender: {cmp.senderEmail}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCategory(cmp.category);
                              setSubject(cmp.subject);
                              setBody(cmp.body);
                              setSubTab('compose');
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            Reuse Draft
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedCampaignId(expanded ? null : cmp.id)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            {expanded ? 'Hide Details' : 'View Details'}
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="pt-3 mt-2 border-t border-slate-200 dark:border-[#1E2430] space-y-2 text-xs">
                          <p className="text-slate-600 dark:text-slate-400">
                            <strong>Recipients ({cmp.recipients.length}):</strong>{' '}
                            {cmp.recipients.join(', ')}
                          </p>
                          {cmp.errorReason && (
                            <p className="text-rose-600 dark:text-rose-400">
                              Error Note: {cmp.errorReason}
                            </p>
                          )}
                          <pre className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D1017] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                            {cmp.body}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Automatic Welcome Emails Log */}
          <div className={`${cardClass} space-y-3`}>
            <h3 className="font-display text-base text-slate-900 dark:text-white">
              Automatic Welcome Emails ({welcomeHistory.length})
            </h3>
            {welcomeHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Welcome emails sent to new consented subscribers will appear here.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1E2430] rounded-xl border border-slate-200 dark:border-[#1E2430] max-h-72 overflow-y-auto">
                {welcomeHistory.map((item) => (
                  <div key={item.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{item.to}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-600 dark:text-slate-400">{item.subject}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          item.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {item.status} ({item.provider})
                      </span>
                      <span className="text-slate-400 text-[11px]">{formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BREVO & SENDER SETUP TAB */}
      {subTab === 'setup' && (
        <div className={`${cardClass} space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300`}>
          <h3 className="font-display text-base text-slate-900 dark:text-white">
            Secure Newsletter Email Service Setup (Brevo or Gmail)
          </h3>
          <p>
            API keys and credentials are kept strictly server-side in environment Secrets and never
            exposed in frontend browser code. Your newsletter system automatically uses the first
            verified provider below:
          </p>
          <ol className="list-decimal pl-5 space-y-2.5">
            <li>
              <strong>Option A — Brevo API (Recommended for Newsletters &amp; Welcome Emails):</strong>{' '}
              Create a free API key at Brevo, verify{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                ankurmishrastudent@gmail.com
              </code>{' '}
              as a sender in Brevo Senders &amp; IP, and add{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                BREVO_API_KEY
              </code>{' '}
              and{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                BREVO_SENDER_EMAIL=ankurmishrastudent@gmail.com
              </code>{' '}
              in your AI Studio Secrets panel.
            </li>
            <li>
              <strong>Option B — Connected Owner Gmail (OAuth 2.0):</strong> Click{' '}
              <em>Connect Owner Gmail</em> above to authorize{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                ankurmishrastudent@gmail.com
              </code>{' '}
              and dispatch newsletters directly from your Gmail account.
            </li>
            <li>
              <strong>Option C — Gmail SMTP App Password or Resend:</strong> Add{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                GMAIL_APP_PASSWORD
              </code>{' '}
              (or <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">RESEND_API_KEY</code>)
              in Secrets for automated background welcome emails and campaigns.
            </li>
          </ol>
        </div>
      )}

      {/* MANDATORY BULK SEND CONFIRMATION MODAL */}
      {confirmBulkModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#1E2430] bg-white dark:bg-[#0B0E14] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 id="bulk-confirm-title" className="font-display text-lg text-slate-900 dark:text-white">
                  Confirm Bulk Newsletter Send
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !sendingBulk && setConfirmBulkModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0D1017] p-4 rounded-xl border border-slate-200 dark:border-[#1E2430]">
              <p>
                <strong>From:</strong> {authorizedSender} ({activeProviderLabel})
              </p>
              <p>
                <strong>Subject:</strong> {subject.trim()}
              </p>
              <p>
                <strong>Category:</strong> {CATEGORY_BADGES[category]}
              </p>
              <p>
                <strong>Recipients:</strong> {targetSubscribers.length} active consented subscriber
                {targetSubscribers.length === 1 ? '' : 's'}
              </p>
              <div className="text-[11px] text-slate-500 pt-1">
                Preview:{' '}
                {targetSubscribers
                  .slice(0, 6)
                  .map((s) => s.email)
                  .join(', ')}
                {targetSubscribers.length > 6 ? ` (+${targetSubscribers.length - 6} more)` : ''}
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each subscriber receives an individual email with an automatic one-click unsubscribe
              link. Please confirm you wish to dispatch this campaign now.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={sendingBulk}
                onClick={() => setConfirmBulkModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingBulk}
                onClick={() => void handleConfirmedSendNewsletter()}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 hidden" />
                <Send className="w-3.5 h-3.5" />
                <span>
                  {sendingBulk
                    ? 'Sending Campaign...'
                    : `Confirm & Send to ${targetSubscribers.length}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
