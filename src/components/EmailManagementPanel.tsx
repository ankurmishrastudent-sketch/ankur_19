import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Forward,
  History,
  Inbox,
  LogOut,
  Mail,
  RefreshCw,
  Reply,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type {
  ContactMessage,
  EmailActionMode,
  EmailHistoryItem,
  EmailSystemStatus,
  GmailMessageDetail,
  GmailMessageSummary,
  HireEnquiry,
  MeetingRequest,
} from '../types/portfolio.ts';
import {
  clearGmailAccessToken,
  getGmailAccessToken,
  GmailAuthError,
  googleSignInForGmail,
  initGmailAuth,
  isEmbeddedPreview,
  logoutGmailAuth,
} from '../utils/gmailAuth.ts';

export interface PrefillEmailDraft {
  mode: 'compose' | 'reply' | 'forward';
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyToMessageId?: string;
  relatedId?: string;
}

interface EmailManagementPanelProps {
  ownerEmail: string;
  getAuthHeaders: (extra?: Record<string, string>) => Record<string, string>;
  onUnauthorized: () => void;
  emailHistory: EmailHistoryItem[];
  onEmailHistoryChange: (next: EmailHistoryItem[]) => void;
  emailStatus: EmailSystemStatus | null;
  onRefreshStatus: () => void;
  messages: ContactMessage[];
  enquiries: HireEnquiry[];
  meetings: MeetingRequest[];
  prefillDraft?: PrefillEmailDraft | null;
  onClearPrefill?: () => void;
}

type MailSubTab = 'compose' | 'inbox' | 'sent' | 'history' | 'setup';

function extractEmailAddress(rawHeader: string): string {
  const match = rawHeader.match(/<([^>]+)>/);
  if (match && match[1]) return match[1].trim();
  const simple = rawHeader.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return simple ? simple[0].trim() : '';
}

function formatDateLabel(raw: string): string {
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EmailManagementPanel({
  ownerEmail,
  getAuthHeaders,
  onUnauthorized,
  emailHistory,
  onEmailHistoryChange,
  emailStatus,
  onRefreshStatus,
  messages,
  enquiries,
  meetings,
  prefillDraft,
  onClearPrefill,
}: EmailManagementPanelProps) {
  const targetGmail = emailStatus?.ownerEmail || ownerEmail || 'ankurmishrastudent@gmail.com';

  const [subTab, setSubTab] = useState<MailSubTab>('compose');
  const [gmailUserEmail, setGmailUserEmail] = useState<string>('');
  const [gmailConnected, setGmailConnected] = useState<boolean>(false);
  const [gmailConnecting, setGmailConnecting] = useState<boolean>(false);
  const [gmailAuthHelperCode, setGmailAuthHelperCode] = useState<string | null>(null);
  const [gmailNotice, setGmailNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Compose / Reply / Forward form state
  const [composeMode, setComposeMode] = useState<'compose' | 'reply' | 'forward'>('compose');
  const [toInput, setToInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [threadIdInput, setThreadIdInput] = useState<string | undefined>(undefined);
  const [inReplyToInput, setInReplyToInput] = useState<string | undefined>(undefined);
  const [relatedIdInput, setRelatedIdInput] = useState<string | undefined>(undefined);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [confirmSyncPendingOpen, setConfirmSyncPendingOpen] = useState(false);
  const [syncingPending, setSyncingPending] = useState(false);

  // Live Gmail Inbox & Sent list state
  const [gmailSearch, setGmailSearch] = useState('');
  const [inboxMessages, setInboxMessages] = useState<GmailMessageSummary[]>([]);
  const [sentMessages, setSentMessages] = useState<GmailMessageSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedGmailMsg, setSelectedGmailMsg] = useState<GmailMessageDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Email History filter & delete confirm
  const [historyFilter, setHistoryFilter] = useState<'all' | 'outbound' | 'inbound_alert'>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<EmailHistoryItem | null>(null);
  const [confirmDeleteHistoryId, setConfirmDeleteHistoryId] = useState<string | null>(null);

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

  useEffect(() => {
    if (!prefillDraft) return;
    setComposeMode(prefillDraft.mode);
    setToInput(prefillDraft.to);
    setSubjectInput(prefillDraft.subject);
    setBodyInput(prefillDraft.body);
    setThreadIdInput(prefillDraft.threadId);
    setInReplyToInput(prefillDraft.inReplyToMessageId);
    setRelatedIdInput(prefillDraft.relatedId);
    setSubTab('compose');
    setGmailNotice(null);
    onClearPrefill?.();
  }, [prefillDraft, onClearPrefill]);

  const loadGmailBox = useCallback(
    async (box: 'inbox' | 'sent', queryStr = gmailSearch) => {
      const token = getGmailAccessToken();
      if (!token) {
        setGmailConnected(false);
        return;
      }
      setLoadingList(true);
      setGmailNotice(null);
      try {
        const params = new URLSearchParams({ box, maxResults: '20' });
        if (queryStr.trim()) params.set('q', queryStr.trim());
        const res = await fetch(`/api/admin/gmail/messages?${params.toString()}`, {
          credentials: 'include',
          headers: getAuthHeaders({ 'X-Gmail-Access-Token': token }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          messages?: GmailMessageSummary[];
          connectedEmail?: string;
          errorCode?: string;
          error?: string;
        };
        if (
          res.status === 401 &&
          data.errorCode !== 'GMAIL_AUTH_REQUIRED' &&
          data.errorCode !== 'GMAIL_ACCOUNT_MISMATCH'
        ) {
          onUnauthorized();
          return;
        }
        if (!res.ok || !data.ok) {
          if (
            res.status === 401 ||
            data.errorCode === 'GMAIL_AUTH_REQUIRED' ||
            data.errorCode === 'GMAIL_ACCOUNT_MISMATCH'
          ) {
            clearGmailAccessToken();
            setGmailConnected(false);
          }
          setGmailNotice({
            type: 'error',
            text: data.error || 'Could not load Gmail messages.',
          });
          return;
        }
        if (data.connectedEmail) setGmailUserEmail(data.connectedEmail);
        if (box === 'inbox') {
          setInboxMessages(data.messages || []);
        } else {
          setSentMessages(data.messages || []);
        }
      } catch {
        setGmailNotice({ type: 'error', text: 'Network error while fetching Gmail messages.' });
      } finally {
        setLoadingList(false);
      }
    },
    [getAuthHeaders, gmailSearch, onUnauthorized]
  );

  const handleOpenGmailDetail = async (id: string) => {
    const token = getGmailAccessToken();
    if (!token) {
      setGmailConnected(false);
      return;
    }
    setLoadingDetail(true);
    setGmailNotice(null);
    try {
      const res = await fetch(`/api/admin/gmail/messages/${encodeURIComponent(id)}`, {
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Gmail-Access-Token': token }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: GmailMessageDetail;
        errorCode?: string;
        error?: string;
      };
      if (
        res.status === 401 &&
        data.errorCode !== 'GMAIL_AUTH_REQUIRED' &&
        data.errorCode !== 'GMAIL_ACCOUNT_MISMATCH'
      ) {
        onUnauthorized();
        return;
      }
      if (!res.ok || !data.ok || !data.message) {
        if (data.errorCode === 'GMAIL_AUTH_REQUIRED' || data.errorCode === 'GMAIL_ACCOUNT_MISMATCH') {
          clearGmailAccessToken();
          setGmailConnected(false);
        }
        setGmailNotice({ type: 'error', text: data.error || 'Unable to load message details.' });
        return;
      }
      setSelectedGmailMsg(data.message);
    } catch {
      setGmailNotice({ type: 'error', text: 'Network error loading message details.' });
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleConnectGoogle = async () => {
    setGmailConnecting(true);
    setGmailNotice(null);
    setGmailAuthHelperCode(null);
    try {
      const { email } = await googleSignInForGmail(targetGmail);
      const signedEmail = (email || '').toLowerCase();
      setGmailUserEmail(signedEmail);
      if (signedEmail && signedEmail !== targetGmail.toLowerCase()) {
        await logoutGmailAuth();
        setGmailConnected(false);
        setGmailNotice({
          type: 'error',
          text: `Please sign in using ${targetGmail} (signed in as ${signedEmail}).`,
        });
        return;
      }
      setGmailConnected(true);
      setGmailNotice({
        type: 'success',
        text: `Connected to Gmail (${signedEmail || targetGmail}). You can now read, reply, forward, and send emails directly.`,
      });
      if (subTab === 'inbox' || subTab === 'sent') {
        await loadGmailBox(subTab);
      }
    } catch (err) {
      if (err instanceof GmailAuthError) {
        setGmailAuthHelperCode(err.code);
        setGmailNotice({ type: 'error', text: err.message });
      } else {
        const msg = err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
        setGmailNotice({ type: 'error', text: msg });
      }
    } finally {
      setGmailConnecting(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await logoutGmailAuth();
    setGmailConnected(false);
    setGmailUserEmail('');
    setGmailAuthHelperCode(null);
    setInboxMessages([]);
    setSentMessages([]);
    setSelectedGmailMsg(null);
    setGmailNotice({ type: 'success', text: 'Disconnected Gmail session cleanly.' });
  };

  const startReply = (params: {
    to: string;
    subject: string;
    quotedText: string;
    date?: string;
    senderLabel?: string;
    threadId?: string;
    inReplyTo?: string;
    relatedId?: string;
  }) => {
    const cleanSubj = /^re:/i.test(params.subject) ? params.subject : `Re: ${params.subject}`;
    const headerLine = `\n\n--- On ${params.date || 'earlier'}, ${params.senderLabel || params.to} wrote ---\n`;
    setComposeMode('reply');
    setToInput(params.to);
    setSubjectInput(cleanSubj);
    setBodyInput(`${headerLine}${params.quotedText}`);
    setThreadIdInput(params.threadId);
    setInReplyToInput(params.inReplyTo);
    setRelatedIdInput(params.relatedId);
    setSubTab('compose');
    setGmailNotice(null);
  };

  const startForward = (params: {
    subject: string;
    originalFrom: string;
    originalTo?: string;
    date?: string;
    bodyText: string;
    relatedId?: string;
  }) => {
    const cleanSubj = /^fwd:/i.test(params.subject) ? params.subject : `Fwd: ${params.subject}`;
    const fwdBlock = [
      '',
      '---------- Forwarded message ----------',
      `From: ${params.originalFrom}`,
      params.date ? `Date: ${params.date}` : '',
      `Subject: ${params.subject}`,
      params.originalTo ? `To: ${params.originalTo}` : '',
      '',
      params.bodyText,
    ]
      .filter(Boolean)
      .join('\n');
    setComposeMode('forward');
    setToInput('');
    setSubjectInput(cleanSubj);
    setBodyInput(fwdBlock);
    setThreadIdInput(undefined);
    setInReplyToInput(undefined);
    setRelatedIdInput(params.relatedId);
    setSubTab('compose');
    setGmailNotice(null);
  };

  const handleRequestSend = (e: FormEvent) => {
    e.preventDefault();
    setGmailNotice(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toInput.trim())) {
      setGmailNotice({ type: 'error', text: 'Please enter a valid recipient email address.' });
      return;
    }
    if (!subjectInput.trim() || !bodyInput.trim()) {
      setGmailNotice({ type: 'error', text: 'Please enter both a subject and message body.' });
      return;
    }
    if (!gmailConnected && !emailStatus?.smtpConfigured && !emailStatus?.resendConfigured) {
      setGmailNotice({
        type: 'error',
        text: `Please click "Sign in with Google" above to connect ${targetGmail} before sending emails.`,
      });
      return;
    }
    setConfirmSendOpen(true);
  };

  const handleConfirmSend = async () => {
    setSendingEmail(true);
    setGmailNotice(null);
    const gmailToken = getGmailAccessToken();
    try {
      const headers = getAuthHeaders({
        'Content-Type': 'application/json',
        ...(gmailToken ? { 'X-Gmail-Access-Token': gmailToken } : {}),
      });
      const res = await fetch('/api/admin/gmail/send', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          to: toInput.trim(),
          subject: subjectInput.trim(),
          body: bodyInput.trim(),
          mode: composeMode,
          threadId: threadIdInput,
          inReplyToMessageId: inReplyToInput,
          relatedId: relatedIdInput,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        errorCode?: string;
        error?: string;
        historyEntry?: EmailHistoryItem;
      };
      if (
        res.status === 401 &&
        data.errorCode !== 'GMAIL_AUTH_REQUIRED' &&
        data.errorCode !== 'GMAIL_ACCOUNT_MISMATCH'
      ) {
        onUnauthorized();
        return;
      }
      if (!res.ok || !data.ok) {
        if (data.errorCode === 'GMAIL_AUTH_REQUIRED' || data.errorCode === 'GMAIL_ACCOUNT_MISMATCH') {
          clearGmailAccessToken();
          setGmailConnected(false);
        }
        setGmailNotice({
          type: 'error',
          text: data.error || 'Could not send email.',
        });
        setConfirmSendOpen(false);
        return;
      }

      if (data.historyEntry) {
        onEmailHistoryChange([data.historyEntry, ...emailHistory]);
      }
      onRefreshStatus();
      setConfirmSendOpen(false);
      setComposeMode('compose');
      setToInput('');
      setSubjectInput('');
      setBodyInput('');
      setThreadIdInput(undefined);
      setInReplyToInput(undefined);
      setRelatedIdInput(undefined);
      setGmailNotice({
        type: 'success',
        text: data.message || 'Email sent successfully via Gmail.',
      });
    } catch {
      setGmailNotice({ type: 'error', text: 'Network error while sending email.' });
      setConfirmSendOpen(false);
    } finally {
      setSendingEmail(false);
    }
  };

  const handleConfirmSyncPending = async () => {
    const gmailToken = getGmailAccessToken();
    if (!gmailToken) {
      setConfirmSyncPendingOpen(false);
      setGmailConnected(false);
      setGmailNotice({
        type: 'error',
        text: `Please click "Sign in with Google" to connect ${targetGmail} before syncing pending alerts.`,
      });
      return;
    }
    setSyncingPending(true);
    setGmailNotice(null);
    try {
      const res = await fetch('/api/admin/gmail/sync-pending', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Gmail-Access-Token': gmailToken }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
        errorCode?: string;
        emailHistory?: EmailHistoryItem[];
      };
      if (
        res.status === 401 &&
        data.errorCode !== 'GMAIL_AUTH_REQUIRED' &&
        data.errorCode !== 'GMAIL_ACCOUNT_MISMATCH'
      ) {
        onUnauthorized();
        return;
      }
      if (!res.ok || !data.ok) {
        if (data.errorCode === 'GMAIL_AUTH_REQUIRED' || data.errorCode === 'GMAIL_ACCOUNT_MISMATCH') {
          clearGmailAccessToken();
          setGmailConnected(false);
        }
        setGmailNotice({
          type: 'error',
          text: data.error || 'Could not deliver pending visitor alerts to Gmail.',
        });
        setConfirmSyncPendingOpen(false);
        return;
      }
      if (Array.isArray(data.emailHistory)) {
        onEmailHistoryChange(data.emailHistory);
      }
      onRefreshStatus();
      setConfirmSyncPendingOpen(false);
      setGmailNotice({
        type: 'success',
        text: data.message || `Pending visitor alerts delivered to ${targetGmail}.`,
      });
    } catch {
      setGmailNotice({ type: 'error', text: 'Network error while syncing alerts to Gmail.' });
      setConfirmSyncPendingOpen(false);
    } finally {
      setSyncingPending(false);
    }
  };

  const handleConfirmDeleteHistory = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/emails/history/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setGmailNotice({ type: 'error', text: 'Could not delete email log entry.' });
        return;
      }
      onEmailHistoryChange(emailHistory.filter((item) => item.id !== id));
      if (selectedHistoryItem?.id === id) setSelectedHistoryItem(null);
      setConfirmDeleteHistoryId(null);
    } catch {
      setGmailNotice({ type: 'error', text: 'Network error deleting history item.' });
    }
  };

  const quickContacts = [
    ...messages.slice(0, 4).map((m) => ({
      label: `${m.name} (Contact)`,
      email: m.email,
      subject: `Re: ${m.subject}`,
      body: m.message,
      date: m.createdAt,
      relatedId: m.id,
    })),
    ...enquiries.slice(0, 4).map((e) => ({
      label: `${e.fullName}${e.company ? ` · ${e.company}` : ''} (${e.enquiryType})`,
      email: e.email,
      subject: `Re: ${e.enquiryType} — ${e.serviceRequired}`,
      body: e.projectDescription,
      date: e.createdAt,
      relatedId: e.id,
    })),
    ...meetings.slice(0, 3).map((m) => ({
      label: `${m.name} (Meeting ${m.preferredDate})`,
      email: m.email,
      subject: `Meeting Confirmation: ${m.preferredDate} at ${m.preferredTime}`,
      body: m.meetingPurpose,
      date: m.createdAt,
      relatedId: m.id,
    })),
  ];

  const filteredHistory = emailHistory.filter((item) => {
    if (historyFilter !== 'all' && item.direction !== historyFilter) return false;
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.to.toLowerCase().includes(q) ||
      item.from.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.body.toLowerCase().includes(q)
    );
  });

  const pendingAlerts = emailHistory.filter(
    (item) => item.direction === 'inbound_alert' && item.status !== 'sent'
  );
  const embeddedPreview = isEmbeddedPreview();
  const gmailWebComposeHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toInput.trim()
  )}&su=${encodeURIComponent(subjectInput.trim())}&body=${encodeURIComponent(bodyInput.trim())}`;

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-[#0B1221] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500';
  const labelClass = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5';

  const currentList = subTab === 'sent' ? sentMessages : inboxMessages;

  return (
    <div className="space-y-6">
      {/* Top Gmail Status & Google Connection Card */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="font-display text-lg sm:text-xl text-[#0B1221] dark:text-white">
              Gmail &amp; Email Management
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-md ${
                gmailConnected
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
              }`}
            >
              {gmailConnected
                ? `Gmail Connected (${gmailUserEmail || targetGmail})`
                : 'Gmail Browser Session Not Connected'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Send, reply, forward, and inspect emails for <strong>{targetGmail}</strong> directly from this dashboard.
            Public Contact &amp; Job Enquiry alerts:{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {emailStatus?.smtpConfigured
                ? 'Gmail SMTP Ready'
                : emailStatus?.resendConfigured
                  ? 'Resend API Ready'
                  : 'Backup Relay (Set GMAIL_APP_PASSWORD for direct SMTP)'}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!gmailConnected ? (
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={gmailConnecting}
              className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white text-[#1F1F1F] hover:bg-slate-50 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{gmailConnecting ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisconnectGoogle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-300 hover:border-rose-400 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Disconnect Gmail</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setComposeMode('compose');
              setToInput(targetGmail);
              setSubjectInput('Portfolio Email Integration Test');
              setBodyInput(
                `Hello Ankur,\n\nThis is a live verification email sent from your Portfolio Admin Dashboard Email Management System to confirm sending and receiving for ${targetGmail}.\n\nTimestamp: ${new Date().toLocaleString()}`
              );
              setThreadIdInput(undefined);
              setInReplyToInput(undefined);
              setRelatedIdInput(undefined);
              setSubTab('compose');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-600/40 dark:border-blue-400/40 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prepare Test Email</span>
          </button>
        </div>
      </div>

      {gmailNotice && (
        <div
          role="alert"
          className={`flex flex-col gap-2 px-4 py-3 rounded-xl border text-xs sm:text-sm ${
            gmailNotice.type === 'success'
              ? 'border-blue-500/35 bg-blue-50 dark:bg-blue-950/40 text-[#0B1221] dark:text-blue-100'
              : 'border-rose-500/35 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {gmailNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-blue-700 dark:text-blue-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            )}
            <span className="flex-1">{gmailNotice.text}</span>
            <button
              type="button"
              onClick={() => {
                setGmailNotice(null);
                setGmailAuthHelperCode(null);
              }}
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {gmailNotice.type === 'error' &&
            (gmailAuthHelperCode === 'popup_blocked' ||
              gmailAuthHelperCode === 'unauthorized_domain' ||
              embeddedPreview) &&
            !gmailConnected && (
              <div className="pl-6.5 flex flex-wrap items-center gap-3 text-xs">
                {typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:opacity-90"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Dashboard in New Tab</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('setup')}
                  className="font-semibold underline text-rose-800 dark:text-rose-200 cursor-pointer"
                >
                  View App Password / Setup Guide →
                </button>
              </div>
            )}
        </div>
      )}

      {pendingAlerts.length > 0 && (
        <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-semibold text-[#0B1221] dark:text-white">
              {pendingAlerts.length} visitor alert{pendingAlerts.length === 1 ? '' : 's'} not yet delivered to {targetGmail} inbox
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {gmailConnected
                ? 'Your Gmail session is connected — push these saved Contact, Job, and Meeting alerts into your Gmail inbox now.'
                : 'These form submissions are saved safely in Email History. Connect Google Sign-In above to push them to your Gmail inbox, or add GMAIL_APP_PASSWORD for instant automatic alerts.'}
            </p>
          </div>
          {gmailConnected ? (
            <button
              type="button"
              onClick={() => setConfirmSyncPendingOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] shrink-0 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Deliver to Gmail Inbox ({pendingAlerts.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={gmailConnecting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-blue-600/40 bg-white dark:bg-[#0B1221] text-blue-700 dark:text-blue-300 shrink-0 cursor-pointer"
            >
              <span>{gmailConnecting ? 'Connecting...' : 'Connect Gmail to Sync'}</span>
            </button>
          )}
        </div>
      )}

      {/* Email Management Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-[#1B2845] pb-3">
        {(
          [
            { id: 'compose', label: composeMode === 'reply' ? 'Compose (Reply)' : composeMode === 'forward' ? 'Compose (Forward)' : 'Compose Email', icon: Send },
            { id: 'inbox', label: 'Gmail Inbox', icon: Inbox },
            { id: 'sent', label: 'Sent Emails', icon: Mail },
            { id: 'history', label: `Email History (${emailHistory.length})`, icon: History },
            { id: 'setup', label: 'Setup & Deployment Guide', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
                if ((tab.id === 'inbox' || tab.id === 'sent') && gmailConnected) {
                  void loadGmailBox(tab.id);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                  : 'border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] text-slate-700 dark:text-slate-300 hover:border-blue-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: COMPOSE / REPLY / FORWARD */}
      {subTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRequestSend}
            className="lg:col-span-8 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#1B2845]">
              <div>
                <h3 className="font-display text-base text-[#0B1221] dark:text-white">
                  {composeMode === 'reply'
                    ? 'Reply to Email Thread'
                    : composeMode === 'forward'
                      ? 'Forward Email'
                      : 'Compose Direct Email'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sending as: <strong>{targetGmail}</strong>{' '}
                  {gmailConnected ? '(via Gmail API)' : emailStatus?.smtpConfigured ? '(via Gmail SMTP)' : ''}
                </p>
              </div>
              {(composeMode !== 'compose' || toInput || subjectInput || bodyInput) && (
                <button
                  type="button"
                  onClick={() => {
                    setComposeMode('compose');
                    setToInput('');
                    setSubjectInput('');
                    setBodyInput('');
                    setThreadIdInput(undefined);
                    setInReplyToInput(undefined);
                    setRelatedIdInput(undefined);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  Clear Draft
                </button>
              )}
            </div>

            <div>
              <label htmlFor="gmail-to" className={labelClass}>
                To (Recipient Email) *
              </label>
              <input
                id="gmail-to"
                type="email"
                required
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                placeholder="visitor@company.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="gmail-subject" className={labelClass}>
                Subject *
              </label>
              <input
                id="gmail-subject"
                type="text"
                required
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                placeholder="Thank you for reaching out — Ankur Mishra"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="gmail-body" className={labelClass}>
                Message *
              </label>
              <textarea
                id="gmail-body"
                rows={9}
                required
                value={bodyInput}
                onChange={(e) => setBodyInput(e.target.value)}
                placeholder="Write your email message here..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                A confirmation dialog will summarize recipient and subject before sending.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {!gmailConnected &&
                  !emailStatus?.smtpConfigured &&
                  !emailStatus?.resendConfigured &&
                  toInput.trim() && (
                    <a
                      href={gmailWebComposeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Draft in Gmail Web</span>
                    </a>
                  )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] hover:opacity-92 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {composeMode === 'reply'
                      ? 'Review & Send Reply'
                      : composeMode === 'forward'
                        ? 'Review & Forward Email'
                        : 'Review & Send Email'}
                  </span>
                </button>
              </div>
            </div>
          </form>

          {/* Quick Reply Presets from Recent Visitors & Recruiters */}
          <div className="lg:col-span-4 p-5 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3 h-fit">
            <h3 className="font-display text-sm font-medium text-[#0B1221] dark:text-white">
              Quick Reply to Recent Visitors
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a contact form message, job enquiry, or meeting request to pre-fill a reply.
            </p>
            {quickContacts.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No visitor submissions yet.</p>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {quickContacts.map((qc) => (
                  <button
                    key={`${qc.relatedId}-${qc.email}`}
                    type="button"
                    onClick={() =>
                      startReply({
                        to: qc.email,
                        subject: qc.subject.replace(/^Re:\s*/i, ''),
                        quotedText: qc.body,
                        date: formatDateLabel(qc.date),
                        senderLabel: qc.label,
                        relatedId: qc.relatedId,
                      })
                    }
                    className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-[#1B2845] hover:border-blue-500 dark:hover:border-blue-400 bg-[#F4F7FB] dark:bg-[#050811] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#0B1221] dark:text-white truncate">
                      {qc.label}
                    </p>
                    <p className="text-[11px] text-blue-700 dark:text-blue-400 truncate mt-0.5">
                      {qc.email}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2 & 3: LIVE GMAIL INBOX & SENT EMAILS */}
      {(subTab === 'inbox' || subTab === 'sent') && (
        <div className="space-y-4">
          {!gmailConnected ? (
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] text-center space-y-4">
              <Inbox className="w-8 h-8 mx-auto text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="font-display text-base text-[#0B1221] dark:text-white">
                  Connect {targetGmail} to view {subTab === 'inbox' ? 'Inbox' : 'Sent Emails'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Sign in with Google above to securely load live emails from your Gmail account with your permission.
                  Tokens stay in memory only and are never saved to browser storage.
                </p>
              </div>
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={gmailConnecting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
              >
                <span>{gmailConnecting ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Message List */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] overflow-hidden flex flex-col">
                <div className="p-3.5 border-b border-slate-200 dark:border-[#1B2845] flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={gmailSearch}
                      onChange={(e) => setGmailSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void loadGmailBox(subTab, gmailSearch);
                        }
                      }}
                      placeholder={`Search ${subTab}...`}
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-[#0B1221] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadGmailBox(subTab, gmailSearch)}
                    disabled={loadingList}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-[#1B2845] max-h-[520px] overflow-y-auto">
                  {loadingList && currentList.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500 text-center">Loading Gmail messages...</p>
                  ) : currentList.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500 text-center">
                      No messages found in {subTab === 'sent' ? 'Sent' : 'Inbox'}.
                    </p>
                  ) : (
                    currentList.map((msg) => {
                      const active = selectedGmailMsg?.id === msg.id;
                      return (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => void handleOpenGmailDetail(msg.id)}
                          className={`w-full text-left p-4 transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-[#0E172A]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className={`text-xs truncate ${
                                msg.unread
                                  ? 'font-bold text-[#0B1221] dark:text-white'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {subTab === 'sent' ? `To: ${msg.to}` : msg.from || 'Unknown Sender'}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                              {formatDateLabel(msg.date)}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] truncate">
                            {msg.subject}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {msg.snippet}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Message Reader */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-5 sm:p-6 min-h-[340px]">
                {loadingDetail ? (
                  <p className="text-sm text-slate-500 py-10 text-center">Loading email content...</p>
                ) : !selectedGmailMsg ? (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <Mail className="w-7 h-7 mx-auto opacity-50" />
                    <p className="text-sm">Select an email from the list to read, reply, or forward.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#1B2845]">
                      <div className="space-y-1 min-w-0">
                        <h3 className="font-display text-lg text-[#0B1221] dark:text-white break-words">
                          {selectedGmailMsg.subject}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 break-all">
                          <strong>From:</strong> {selectedGmailMsg.from}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                          <strong>To:</strong> {selectedGmailMsg.to} · {formatDateLabel(selectedGmailMsg.date)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const replyAddr =
                              extractEmailAddress(selectedGmailMsg.replyTo || '') ||
                              extractEmailAddress(
                                subTab === 'sent' ? selectedGmailMsg.to : selectedGmailMsg.from
                              );
                            startReply({
                              to: replyAddr,
                              subject: selectedGmailMsg.subject,
                              quotedText: selectedGmailMsg.bodyText,
                              date: selectedGmailMsg.date,
                              senderLabel: selectedGmailMsg.from,
                              threadId: selectedGmailMsg.threadId,
                              inReplyTo: selectedGmailMsg.messageIdHeader,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reply</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startForward({
                              subject: selectedGmailMsg.subject,
                              originalFrom: selectedGmailMsg.from,
                              originalTo: selectedGmailMsg.to,
                              date: selectedGmailMsg.date,
                              bodyText: selectedGmailMsg.bodyText,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                        >
                          <Forward className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Forward</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#050811] border border-slate-200 dark:border-[#1B2845] text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed max-h-[380px] overflow-y-auto">
                      {selectedGmailMsg.bodyText}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: COMPLETE PORTFOLIO EMAIL HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${emailHistory.length})` },
                  {
                    id: 'outbound',
                    label: `Sent / Replies (${emailHistory.filter((x) => x.direction === 'outbound').length})`,
                  },
                  {
                    id: 'inbound_alert',
                    label: `Form Inbox Alerts (${emailHistory.filter((x) => x.direction === 'inbound_alert').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHistoryFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                    historyFilter === f.id
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                      : 'border border-slate-200 dark:border-[#1B2845] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Filter by email or subject..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811] text-[#0B1221] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] divide-y divide-slate-200 dark:divide-[#1B2845] max-h-[520px] overflow-y-auto">
              {filteredHistory.length === 0 ? (
                <p className="p-8 text-xs text-slate-500 text-center">No email history records match this filter.</p>
              ) : (
                filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedHistoryItem(item)}
                    className={`p-4 cursor-pointer transition-colors ${
                      selectedHistoryItem?.id === item.id
                        ? 'bg-blue-50 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-[#0E172A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
                        <span>{item.mode}</span>
                        <span>·</span>
                        <span>{item.provider}</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          item.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {item.status === 'sent' ? 'Delivered' : 'Logged Locally'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#0B1221] dark:text-white truncate">
                      {item.subject}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.direction === 'outbound' ? `To: ${item.to}` : `From: ${item.from}`} ·{' '}
                      {formatDateLabel(item.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-5 sm:p-6">
              {!selectedHistoryItem ? (
                <div className="py-14 text-center text-slate-500 space-y-2">
                  <Clock className="w-7 h-7 mx-auto opacity-50" />
                  <p className="text-sm">Select an email history item to inspect, reply, or forward.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#1B2845]">
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-display text-base font-medium text-[#0B1221] dark:text-white break-words">
                        {selectedHistoryItem.subject}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                        <strong>From:</strong> {selectedHistoryItem.from} → <strong>To:</strong>{' '}
                        {selectedHistoryItem.to}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDateLabel(selectedHistoryItem.createdAt)} · Provider: {selectedHistoryItem.provider}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const replyAddr =
                            selectedHistoryItem.replyTo ||
                            (selectedHistoryItem.direction === 'outbound'
                              ? selectedHistoryItem.to
                              : selectedHistoryItem.from);
                          startReply({
                            to: replyAddr,
                            subject: selectedHistoryItem.subject,
                            quotedText: selectedHistoryItem.body,
                            date: formatDateLabel(selectedHistoryItem.createdAt),
                            senderLabel: selectedHistoryItem.from,
                            threadId: selectedHistoryItem.threadId,
                            relatedId: selectedHistoryItem.relatedId,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                      >
                        <Reply className="w-3.5 h-3.5" /> Reply
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          startForward({
                            subject: selectedHistoryItem.subject,
                            originalFrom: selectedHistoryItem.from,
                            originalTo: selectedHistoryItem.to,
                            date: formatDateLabel(selectedHistoryItem.createdAt),
                            bodyText: selectedHistoryItem.body,
                            relatedId: selectedHistoryItem.relatedId,
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Forward className="w-3.5 h-3.5" /> Forward
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteHistoryId(selectedHistoryItem.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Delete email log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#050811] border border-slate-200 dark:border-[#1B2845] text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words max-h-[340px] overflow-y-auto">
                    {selectedHistoryItem.body}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: GMAIL AUTHORIZATION & DEPLOYMENT SETUP GUIDE */}
      {subTab === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <h3 className="font-display text-base text-[#0B1221] dark:text-white">
                1. Admin Dashboard Gmail Authorization
              </h3>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                Open the <strong>Email Management</strong> tab inside your Admin Dashboard and click{' '}
                <strong>Sign in with Google</strong>.
              </li>
              <li>
                Choose your owner account (<strong>{targetGmail}</strong>) and approve permission to read and send
                Gmail messages.
              </li>
              <li>
                Your browser session holds the authorization token strictly in memory (never in localStorage), and all
                Gmail reads/sends route securely through your backend API.
              </li>
              <li>
                Once connected, you can inspect <strong>Gmail Inbox</strong>, check <strong>Sent Emails</strong>, and
                use <strong>Compose</strong>, <strong>Reply</strong>, and <strong>Forward</strong> without opening Gmail
                manually.
              </li>
            </ol>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <h3 className="font-display text-base text-[#0B1221] dark:text-white">
                2. Direct Inbox Alerts on Public Contact &amp; Job Forms
              </h3>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                Public visitors submit the <strong>Contact Form</strong>, <strong>Job / Opportunity Form</strong>, and{' '}
                <strong>Book a Meeting</strong> form without needing a Google account.
              </li>
              <li>
                To guarantee direct delivery to <strong>{targetGmail}</strong> on deployment, add a 16-character Gmail
                App Password (from Google Account → Security → 2-Step Verification → App passwords) to{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">GMAIL_APP_PASSWORD</code>{' '}
                and set{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">GMAIL_USER={targetGmail}</code>{' '}
                in AI Studio Secrets / deployment environment variables.
              </li>
              <li>
                Alternatively, set{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">RESEND_API_KEY</code> on
                the backend, or every form submission also stays saved in Admin Inbox &amp; Email History.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* MANDATORY CONFIRM SEND MODAL */}
      {confirmSendOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-send-title"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="confirm-send-title" className="font-display text-lg text-[#0B1221] dark:text-white">
                  Confirm Sending Email via Gmail
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Please review the details below before sending this email on your behalf.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label="Close confirmation dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F7FB] dark:bg-[#050811] border border-slate-200 dark:border-[#1B2845] space-y-1.5 text-xs">
              <p>
                <strong>Action:</strong>{' '}
                {composeMode === 'reply'
                  ? 'Reply to Thread'
                  : composeMode === 'forward'
                    ? 'Forward Email'
                    : 'New Email'}
              </p>
              <p>
                <strong>From:</strong> {targetGmail}
              </p>
              <p>
                <strong>To:</strong> {toInput}
              </p>
              <p>
                <strong>Subject:</strong> {subjectInput}
              </p>
              <p>
                <strong>Delivery:</strong> {gmailConnected ? 'Connected Gmail API' : 'Backend SMTP'}
              </p>
              <div className="pt-2 mt-2 border-t border-slate-200 dark:border-[#1B2845] text-slate-600 dark:text-slate-300 whitespace-pre-wrap line-clamp-5">
                {bodyInput}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                disabled={sendingEmail}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSend()}
                disabled={sendingEmail}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sendingEmail ? 'Sending...' : 'Confirm & Send Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM SYNC PENDING ALERTS MODAL */}
      {confirmSyncPendingOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-sync-pending-title"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-6 space-y-4 shadow-2xl">
            <h3 id="confirm-sync-pending-title" className="font-display text-base text-[#0B1221] dark:text-white">
              Deliver Pending Alerts to Gmail?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Send <strong>{Math.min(15, pendingAlerts.length)}</strong> saved visitor alert
              {pendingAlerts.length === 1 ? '' : 's'} into <strong>{targetGmail}</strong> using your connected Gmail account.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSyncPendingOpen(false)}
                disabled={syncingPending}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSyncPending()}
                disabled={syncingPending}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer disabled:opacity-60"
              >
                {syncingPending ? 'Delivering...' : 'Deliver to Gmail'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE EMAIL LOG MODAL */}
      {confirmDeleteHistoryId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-del-history-title"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] p-6 space-y-4 shadow-2xl">
            <h3 id="confirm-del-history-title" className="font-display text-base text-[#0B1221] dark:text-white">
              Delete Email Log Entry?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This removes the record from your local portfolio Email History log. Your Gmail mailbox copy is unaffected.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteHistoryId(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteHistory(confirmDeleteHistoryId)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white cursor-pointer"
              >
                Delete Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
