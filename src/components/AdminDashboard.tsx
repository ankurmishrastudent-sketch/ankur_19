import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Ban,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Flag,
  Forward,
  History,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Reply,
  RotateCcw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { DEFAULT_INTERNSHIP_UPDATE, DEFAULT_PORTFOLIO } from '../data/defaultPortfolio.ts';
import type {
  AnalyticsSummary,
  BlockedOffender,
  BlogCategory,
  BlogPostItem,
  CertificationItem,
  CommentReportItem,
  ContactMessage,
  EducationItem,
  EmailHistoryItem,
  EmailSystemStatus,
  HireEnquiry,
  InternshipUpdateInfo,
  JourneyItem,
  LeadershipItem,
  MeetingRequest,
  ModerationLogEntry,
  NewsletterCampaignItem,
  NewsletterSubscriber,
  PortfolioData,
  PortfolioVersionEntry,
  PostCategory,
  PostItem,
  ProjectItem,
  ProjectStatus,
  ServiceItem,
  SkillCategory,
  SkillItem,
  SpamProtectionStats,
  TestimonialItem,
  TestimonialStatus,
} from '../types/portfolio.ts';
import { normalizePortfolioData } from '../utils/portfolioNormalize.ts';
import { notifyPortfolioUpdated } from '../utils/portfolioSync.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { AdminDesignStudio } from './AdminDesignStudio.tsx';
import { AdminLivePreviewModal } from './AdminLivePreviewModal.tsx';
import { AdminPageBuilder } from './AdminPageBuilder.tsx';
import { EmailManagementPanel, type PrefillEmailDraft } from './EmailManagementPanel.tsx';
import { NewsletterManagementPanel } from './NewsletterManagementPanel.tsx';

interface AdminDashboardProps {
  portfolio: PortfolioData;
  onPublished: (updated: PortfolioData) => void;
  onClose: () => void;
}

type AdminTab =
  | 'analytics'
  | 'emails'
  | 'newsletter'
  | 'builder'
  | 'headings'
  | 'navigation'
  | 'design'
  | 'services'
  | 'profile'
  | 'about'
  | 'education'
  | 'projects'
  | 'journey'
  | 'posts'
  | 'blog'
  | 'testimonials'
  | 'enquiries'
  | 'meetings'
  | 'contact'
  | 'versions'
  | 'security';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({ portfolio, onPublished, onClose }: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [ownerEmail, setOwnerEmail] = useState('');
  const authTokenRef = useRef<string>(
    (() => {
      try {
        return sessionStorage.getItem('am_admin_token') || '';
      } catch {
        return '';
      }
    })()
  );

  const [emailInput, setEmailInput] = useState('');
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('password');
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [otpInput, setOtpInput] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpRequesting, setOtpRequesting] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [draft, setDraft] = useState<PortfolioData>(() =>
    structuredClone(normalizePortfolioData(portfolio))
  );
  const [hasUnsavedDraft, setHasUnsavedDraft] = useState(false);
  const hasUnsavedDraftRef = useRef(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [versions, setVersions] = useState<PortfolioVersionEntry[]>([]);
  const [versionLabelInput, setVersionLabelInput] = useState('');
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [enquiries, setEnquiries] = useState<HireEnquiry[]>([]);
  const [meetings, setMeetings] = useState<MeetingRequest[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [commentReports, setCommentReports] = useState<CommentReportItem[]>([]);
  const [moderationLogs, setModerationLogs] = useState<ModerationLogEntry[]>([]);
  const [blockedOffenders, setBlockedOffenders] = useState<BlockedOffender[]>([]);
  const [commentFilter, setCommentFilter] = useState<'all' | TestimonialStatus>('all');
  const [moderationSubTab, setModerationSubTab] = useState<'comments' | 'reports' | 'logs' | 'blocked'>('comments');
  const [newsletter, setNewsletter] = useState<NewsletterSubscriber[]>([]);
  const [newsletterCampaigns, setNewsletterCampaigns] = useState<NewsletterCampaignItem[]>([]);
  const [emailHistory, setEmailHistory] = useState<EmailHistoryItem[]>([]);
  const [emailStatus, setEmailStatus] = useState<EmailSystemStatus | null>(null);
  const [spamStats, setSpamStats] = useState<SpamProtectionStats | null>(null);
  const [emailPrefill, setEmailPrefill] = useState<PrefillEmailDraft | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [syncInfo, setSyncInfo] = useState<{
    intervalSeconds: number;
    lastSyncedAt: string;
    syncCount: number;
  } | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [newPostDraft, setNewPostDraft] = useState<{
    title: string;
    category: PostCategory;
    publishedAt: string;
    content: string;
    imageUrl: string;
    imageAlt: string;
    externalUrl: string;
    externalLabel: string;
    pinned: boolean;
  }>(() => ({
    title: '',
    category: 'Update',
    publishedAt: new Date().toISOString().slice(0, 10),
    content: '',
    imageUrl: '',
    imageAlt: '',
    externalUrl: '',
    externalLabel: '',
    pinned: false,
  }));

  const updateDraft = (updater: PortfolioData | ((prev: PortfolioData) => PortfolioData)) => {
    hasUnsavedDraftRef.current = true;
    setHasUnsavedDraft(true);
    setDraft(updater);
  };

  const getAuthHeaders = (extra?: Record<string, string>): Record<string, string> => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
      ...(extra || {}),
    };
    if (authTokenRef.current) {
      headers.Authorization = `Bearer ${authTokenRef.current}`;
    }
    return headers;
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return { authenticated: false };
        return (await res.json()) as { authenticated?: boolean; email?: string };
      })
      .then((data) => {
        if (active) {
          setAuthenticated(Boolean(data.authenticated));
          if (data.email) setOwnerEmail(data.email);
        }
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadAdminBootstrap = async (preserveDraft = false) => {
    setLoadingAdmin(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        authTokenRef.current = '';
        try {
          sessionStorage.removeItem('am_admin_token');
        } catch {
          // Ignore storage error
        }
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        portfolio?: PortfolioData;
        hasSavedDraft?: boolean;
        versions?: PortfolioVersionEntry[];
        messages?: ContactMessage[];
        enquiries?: HireEnquiry[];
        meetings?: MeetingRequest[];
        testimonials?: TestimonialItem[];
        commentReports?: CommentReportItem[];
        moderationLogs?: ModerationLogEntry[];
        blockedOffenders?: BlockedOffender[];
        newsletter?: NewsletterSubscriber[];
        newsletterCampaigns?: NewsletterCampaignItem[];
        emailHistory?: EmailHistoryItem[];
        emailStatus?: EmailSystemStatus;
        spamStats?: SpamProtectionStats;
        analytics?: AnalyticsSummary;
        syncStatus?: { intervalSeconds: number; lastSyncedAt: string; syncCount: number };
      };
      if (data.portfolio && !preserveDraft && !hasUnsavedDraftRef.current) {
        setDraft(structuredClone(normalizePortfolioData(data.portfolio)));
      }
      if (typeof data.hasSavedDraft === 'boolean') {
        setHasSavedDraft(data.hasSavedDraft);
      }
      if (Array.isArray(data.versions)) {
        setVersions(data.versions);
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
      setMeetings(Array.isArray(data.meetings) ? data.meetings : []);
      setTestimonials(Array.isArray(data.testimonials) ? data.testimonials : []);
      setCommentReports(Array.isArray(data.commentReports) ? data.commentReports : []);
      setModerationLogs(Array.isArray(data.moderationLogs) ? data.moderationLogs : []);
      setBlockedOffenders(Array.isArray(data.blockedOffenders) ? data.blockedOffenders : []);
      setNewsletter(Array.isArray(data.newsletter) ? data.newsletter : []);
      setNewsletterCampaigns(Array.isArray(data.newsletterCampaigns) ? data.newsletterCampaigns : []);
      setEmailHistory(Array.isArray(data.emailHistory) ? data.emailHistory : []);
      if (data.emailStatus) setEmailStatus(data.emailStatus);
      if (data.spamStats) setSpamStats(data.spamStats);
      if (data.analytics) setAnalytics(data.analytics);
      if (data.syncStatus) setSyncInfo(data.syncStatus);
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingAdmin(false);
    }
  };

  const refreshSpamStats = async () => {
    try {
      const res = await fetch('/api/admin/spam-protection', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setSpamStats((await res.json()) as SpamProtectionStats);
      }
    } catch {
      // Ignore transient errors
    }
  };

  const refreshEmailStatus = async () => {
    try {
      const res = await fetch('/api/admin/emails/status', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setEmailStatus((await res.json()) as EmailSystemStatus);
      }
    } catch {
      // Ignore transient errors
    }
  };

  const openEmailAction = (draftEmail: PrefillEmailDraft) => {
    setEmailPrefill(draftEmail);
    setActiveTab('emails');
  };

  useEffect(() => {
    if (!authenticated) return;
    void loadAdminBootstrap(hasUnsavedDraft);
    const interval = window.setInterval(() => {
      void loadAdminBootstrap(true);
    }, 300_000);
    return () => window.clearInterval(interval);
  }, [authenticated]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [otpCooldown]);

  const handleRequestOtp = async () => {
    setAuthError('');
    setOtpSentMsg('');
    if (!emailInput.trim()) {
      setAuthError('Please enter your authorized Gmail address first.');
      return;
    }
    setOtpRequesting(true);
    try {
      const res = await fetch('/api/admin/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim() }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as { sent?: boolean; message?: string; error?: string })
        : {};
      if (!res.ok) {
        setAuthError(data.error || 'Could not send 6-digit OTP.');
      } else if (data.sent) {
        setOtpStep('verify');
        setOtpCooldown(30);
        setOtpSentMsg(data.message || '6-digit OTP sent to your Gmail inbox.');
      } else {
        setAuthError(
          data.message || 'Gmail delivery is unavailable. Please sign in with Email + Passcode.'
        );
      }
    } catch {
      setAuthError('Unable to reach server for Gmail OTP.');
    } finally {
      setOtpRequesting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!emailInput.trim()) {
      setAuthError('Authorized email is required.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          otp: authMethod === 'otp' ? otpInput.trim() : undefined,
          password: authMethod === 'password' ? passwordInput : undefined,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as {
            authenticated?: boolean;
            token?: string;
            email?: string;
            error?: string;
          })
        : {};
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        authTokenRef.current = data.token || '';
        try {
          if (data.token) sessionStorage.setItem('am_admin_token', data.token);
        } catch {
          // Ignore storage error
        }
        if (data.email) setOwnerEmail(data.email);
        setAuthenticated(true);
        setPasswordInput('');
        setOtpInput('');
        setOtpSentMsg('');
      }
    } catch {
      setAuthError('Network error during login.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    authTokenRef.current = '';
    try {
      sessionStorage.removeItem('am_admin_token');
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Clear local session state even if network request fails
    }
    setAuthenticated(false);
    setNotice(null);
    setMessages([]);
    setEnquiries([]);
    setMeetings([]);
    setTestimonials([]);
    setAnalytics(null);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/draft', {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(draft),
      });
      const ct = res.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await res.json()) as { ok?: boolean; draft?: PortfolioData; error?: string })
        : {};
      if (!res.ok || !payload.draft) {
        setNotice({ type: 'error', text: payload.error || 'Could not save draft.' });
      } else {
        setDraft(structuredClone(normalizePortfolioData(payload.draft)));
        hasUnsavedDraftRef.current = false;
        setHasUnsavedDraft(false);
        setHasSavedDraft(true);
        setNotice({
          type: 'success',
          text: 'Draft saved privately on server. Public site stays unchanged until you Publish.',
        });
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to reach server while saving draft.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardDraft = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/draft/discard', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const ct = res.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await res.json()) as { ok?: boolean; portfolio?: PortfolioData; error?: string })
        : {};
      if (!res.ok || !payload.portfolio) {
        setNotice({ type: 'error', text: payload.error || 'Could not discard draft.' });
      } else {
        setDraft(structuredClone(normalizePortfolioData(payload.portfolio)));
        hasUnsavedDraftRef.current = false;
        setHasUnsavedDraft(false);
        setHasSavedDraft(false);
        setNotice({ type: 'success', text: 'Draft discarded. Editor reset to current live website.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Unable to reach server while discarding draft.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePublish = async (customLabel?: string, overrideDraft?: PortfolioData) => {
    setSaving(true);
    setNotice(null);
    try {
      const targetDraft = overrideDraft || draft;
      const label = (customLabel ?? versionLabelInput).trim();
      const res = await fetch('/api/admin/portfolio', {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          ...targetDraft,
          ...(label ? { _versionLabel: label } : {}),
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await res.json()) as {
            ok?: boolean;
            portfolio?: PortfolioData;
            publicPortfolio?: PortfolioData;
            versions?: PortfolioVersionEntry[];
            error?: string;
          })
        : {};
      if (!res.ok || !payload.portfolio) {
        setNotice({ type: 'error', text: payload.error || 'Could not publish changes.' });
      } else {
        setDraft(structuredClone(normalizePortfolioData(payload.portfolio)));
        if (Array.isArray(payload.versions)) {
          setVersions(payload.versions);
        }
        hasUnsavedDraftRef.current = false;
        setHasUnsavedDraft(false);
        setHasSavedDraft(false);
        setVersionLabelInput('');
        onPublished(payload.publicPortfolio || payload.portfolio);
        notifyPortfolioUpdated();
        setNotice({
          type: 'success',
          text: 'Changes saved and published live across all linked sections. A version snapshot was archived for rollback.',
        });
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to reach server while saving.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (versionId: string, mode: 'draft' | 'publish') => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/versions/${versionId}/restore`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ mode }),
      });
      const ct = res.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await res.json()) as {
            ok?: boolean;
            mode?: 'draft' | 'publish';
            portfolio?: PortfolioData;
            publicPortfolio?: PortfolioData;
            versions?: PortfolioVersionEntry[];
            hasSavedDraft?: boolean;
            error?: string;
          })
        : {};
      if (!res.ok || !payload.portfolio) {
        setNotice({ type: 'error', text: payload.error || 'Could not restore version.' });
      } else {
        setDraft(structuredClone(normalizePortfolioData(payload.portfolio)));
        if (Array.isArray(payload.versions)) setVersions(payload.versions);
        hasUnsavedDraftRef.current = false;
        setHasUnsavedDraft(false);
        setHasSavedDraft(Boolean(payload.hasSavedDraft));
        if (mode === 'publish') {
          onPublished(payload.publicPortfolio || payload.portfolio);
          notifyPortfolioUpdated();
          setNotice({ type: 'success', text: 'Previous version restored and published live.' });
        } else {
          setNotice({
            type: 'success',
            text: 'Previous version loaded into private Draft. Preview and click Save & Publish when ready.',
          });
        }
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to restore selected version.' });
    } finally {
      setSaving(false);
    }
  };

  const handleClearHistory = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/versions/clear-history', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        versions?: PortfolioVersionEntry[];
        moderationLogs?: ModerationLogEntry[];
        blockedOffenders?: BlockedOffender[];
        emailHistory?: EmailHistoryItem[];
        newsletterCampaigns?: NewsletterCampaignItem[];
        spamStats?: SpamProtectionStats;
        analytics?: AnalyticsSummary;
        hasSavedDraft?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: 'error', text: payload.error || 'Could not clear history.' });
      } else {
        if (Array.isArray(payload.versions)) setVersions(payload.versions);
        setModerationLogs(payload.moderationLogs || []);
        setCommentReports([]);
        setBlockedOffenders(payload.blockedOffenders || []);
        setEmailHistory(payload.emailHistory || []);
        setNewsletterCampaigns(payload.newsletterCampaigns || []);
        if (payload.spamStats) setSpamStats(payload.spamStats);
        if (payload.analytics) setAnalytics(payload.analytics);
        setHasSavedDraft(Boolean(payload.hasSavedDraft));
        setNotice({ type: 'success', text: 'All older history cleared. Only the latest version is kept.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to clear older history.' });
    } finally {
      setSaving(false);
    }
  };

  const uploadFile = async (
    file: File,
    kind: 'avatar' | 'resume' | 'certificate' | 'project' | 'media',
    key: string
  ) => {
    setUploadingKey(key);
    setNotice(null);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
          kind,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const payload = ct.includes('application/json')
        ? ((await res.json()) as {
            fileUrl?: string;
            originalName?: string;
            mimeType?: string;
            storedName?: string;
            error?: string;
          })
        : {};
      if (!res.ok || !payload.fileUrl) {
        setNotice({ type: 'error', text: payload.error || 'Upload failed.' });
        return null;
      }
      return {
        fileUrl: payload.fileUrl,
        originalName: payload.originalName || file.name,
        mimeType: payload.mimeType || file.type,
        storedName: payload.storedName || file.name,
      };
    } catch {
      setNotice({ type: 'error', text: 'Failed to upload file.' });
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'avatar', 'avatar');
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        profile: { ...prev.profile, photoUrl: uploaded.fileUrl },
      }));
      setNotice({ type: 'success', text: 'Photo uploaded. Click "Save & Publish" to go live.' });
    }
    e.target.value = '';
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'resume', 'resume');
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          resumeFileUrl: '/api/resume/download',
          resumeOriginalName: uploaded.storedName,
          resumeUpdatedAt: new Date().toISOString().slice(0, 10),
        },
      }));
      setNotice({
        type: 'success',
        text: `Resume "${uploaded.originalName}" uploaded and live for preview & PDF download.`,
      });
      notifyPortfolioUpdated();
    }
    e.target.value = '';
  };

  const handleProjectImageUpload = async (projId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'project', projId);
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projId ? { ...p, imageUrl: uploaded.fileUrl } : p
        ),
      }));
      setNotice({ type: 'success', text: 'Project image uploaded. Click "Save & Publish".' });
    }
    e.target.value = '';
  };

  const handleProjectGalleryUpload = async (projId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'project', `${projId}_gallery`);
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projId
            ? {
                ...p,
                galleryImages: [...(Array.isArray(p.galleryImages) ? p.galleryImages : []), uploaded.fileUrl],
              }
            : p
        ),
      }));
      setNotice({ type: 'success', text: 'Gallery image added. Click "Save & Publish".' });
    }
    e.target.value = '';
  };

  const handleCertificateUpload = async (certId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'certificate', certId);
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        certifications: (prev.certifications || []).map((c) =>
          c.id === certId
            ? {
                ...c,
                fileUrl: uploaded.fileUrl,
                fileName: uploaded.originalName,
                fileMimeType: uploaded.mimeType,
              }
            : c
        ),
      }));
      setNotice({ type: 'success', text: 'Certificate uploaded. Click "Save & Publish" to go live.' });
    }
    e.target.value = '';
  };

  const handleNewPostImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'media', 'new_post_img');
    if (uploaded) {
      setNewPostDraft((prev) => ({
        ...prev,
        imageUrl: uploaded.fileUrl,
        imageAlt: prev.imageAlt || uploaded.originalName,
      }));
    }
    e.target.value = '';
  };

  const handleExistingPostImageUpload = async (postId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file, 'media', `post_img_${postId}`);
    if (uploaded) {
      updateDraft((prev) => ({
        ...prev,
        posts: (prev.posts || []).map((p) =>
          p.id === postId
            ? { ...p, imageUrl: uploaded.fileUrl, imageAlt: p.imageAlt || uploaded.originalName }
            : p
        ),
      }));
      setNotice({ type: 'success', text: 'Post image attached. Click "Save & Publish" to go live.' });
    }
    e.target.value = '';
  };

  const handleExportEnquiriesCsv = async () => {
    try {
      const res = await fetch('/api/admin/enquiries/export', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ownerSlug = (draft.profile.fullName || 'Portfolio').trim().replace(/[^a-zA-Z0-9]+/g, '_');
      a.download = `${ownerSlug}_Enquiries_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setNotice({ type: 'error', text: 'Failed to export enquiry records.' });
    }
  };

  const handleDownloadBackup = async () => {
    setNotice(null);
    try {
      const res = await fetch('/api/admin/backup', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setNotice({ type: 'error', text: 'Could not generate backup archive.' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ankur-mishra-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice({ type: 'success', text: 'Full portfolio content backup downloaded cleanly.' });
    } catch {
      setNotice({ type: 'error', text: 'Failed to reach server while creating backup.' });
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (newPw !== confirmPw) {
      setNotice({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await res.json()) as { error?: string; message?: string })
        : {};
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Could not update password.' });
      } else {
        setNotice({ type: 'success', text: data.message || 'Passcode updated.' });
        setCurrentPw('');
        setNewPw('');
        setConfirmPw('');
      }
    } catch {
      setNotice({ type: 'error', text: 'Unable to reach server while updating passcode.' });
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#243760] bg-[#F4F7FB] dark:bg-[#080E1A] text-[#0B1220] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#244B8F]';
  const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  if (authenticated === null) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] flex items-center justify-center p-6">
        <p className="text-sm text-slate-600 dark:text-slate-400">Verifying owner access...</p>
      </div>
    );
  }

  // Strictly Private Unauthenticated Wall (never exposes dashboard content)
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#243760] bg-white dark:bg-[#101A2F] p-7 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#0B1220] dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Portfolio</span>
            </button>
            <Lock className="w-4 h-4 text-[#244B8F] dark:text-[#C8A96A]" />
          </div>

          <h1 className="font-display text-2xl font-normal text-[#0B1220] dark:text-white mb-2">
            Private Owner Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            Restricted strictly to the verified portfolio owner. Public visitors cannot register or access admin controls.
          </p>

          <div className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-lg bg-slate-100 dark:bg-[#07090D] border border-slate-200 dark:border-[#1E2430]">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('password');
                setAuthError('');
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                authMethod === 'password'
                  ? 'bg-white dark:bg-[#141923] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Email + Passcode
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('otp');
                setAuthError('');
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                authMethod === 'otp'
                  ? 'bg-white dark:bg-[#141923] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Gmail 6-Digit OTP
            </button>
          </div>

          <form
            onSubmit={(e) => {
              if (authMethod === 'otp' && otpStep === 'request') {
                e.preventDefault();
                void handleRequestOtp();
                return;
              }
              void handleLogin(e);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="admin-email" className={labelClass}>
                Authorized Owner Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                disabled={authMethod === 'otp' && otpStep === 'verify'}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Enter authorized owner email"
                className={`${inputClass} disabled:opacity-60`}
              />
            </div>

            {authMethod === 'password' ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="admin-password" className={labelClass}>
                    Owner Passcode
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter owner passcode"
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#244B8F] hover:bg-[#1D3E7A] text-white transition-colors cursor-pointer"
                >
                  {authBusy ? 'Verifying...' : 'Sign In to Dashboard'}
                </button>
              </div>
            ) : otpStep === 'request' ? (
              <button
                type="submit"
                disabled={otpRequesting}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#244B8F] hover:bg-[#1D3E7A] text-white transition-colors cursor-pointer"
              >
                {otpRequesting ? 'Sending OTP...' : 'Send 6-Digit OTP to Gmail'}
              </button>
            ) : (
              <div className="space-y-4">
                {otpSentMsg && (
                  <div className="p-3 rounded-lg border border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 text-xs text-[#0B1221] dark:text-blue-100">
                    {otpSentMsg}
                  </div>
                )}
                <div>
                  <label htmlFor="admin-otp" className={labelClass}>
                    6-Digit Gmail OTP
                  </label>
                  <input
                    id="admin-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className={`${inputClass} font-mono-tabular text-center text-lg tracking-[0.35em]`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy || otpInput.length !== 6}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white disabled:opacity-60 cursor-pointer"
                >
                  {authBusy ? 'Verifying...' : 'Verify OTP & Sign In'}
                </button>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('request');
                      setOtpInput('');
                    }}
                    className="text-slate-500 cursor-pointer"
                  >
                    Change Email
                  </button>
                  <button
                    type="button"
                    disabled={otpCooldown > 0 || otpRequesting}
                    onClick={handleRequestOtp}
                    className="text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer disabled:opacity-50"
                  >
                    {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </div>
            )}

            {authError && (
              <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                {authError}
              </p>
            )}
          </form>
        </div>
      </div>
    );
  }

  const openReportsCount = commentReports.filter((r) => r.status === 'open').length;
  const reviewQueueCount =
    testimonials.filter(
      (t) => t.status === 'pending' || t.status === 'appealed' || t.status === 'flagged'
    ).length + openReportsCount;
  const activeSubscriberCount = newsletter.filter(
    (s) => s.status !== 'unsubscribed' && s.consent !== false
  ).length;

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'analytics', label: 'Analytics' },
    { id: 'emails', label: emailHistory.length ? `Email Management (${emailHistory.length})` : 'Email Management' },
    {
      id: 'newsletter',
      label: activeSubscriberCount
        ? `Newsletter (${activeSubscriberCount})`
        : 'Newsletter & Subscribers',
    },
    { id: 'builder', label: 'Pages & Sections' },
    { id: 'headings', label: 'Headings & Copy' },
    { id: 'navigation', label: 'Navigation' },
    { id: 'design', label: 'Design & Theme' },
    { id: 'profile', label: 'Homepage & Status' },
    { id: 'about', label: 'About Me' },
    { id: 'education', label: 'Education & Skills' },
    { id: 'projects', label: 'My Projects' },
    {
      id: 'posts',
      label: (draft.posts || []).length ? `My Posts (${(draft.posts || []).length})` : 'My Posts',
    },
    { id: 'blog', label: 'Blog & Insights' },
    { id: 'journey', label: 'My Learning Journey' },
    { id: 'services', label: 'Internship & Availability' },
    {
      id: 'testimonials',
      label: reviewQueueCount ? `Comments & Moderation (${reviewQueueCount})` : 'Comments & Moderation',
    },
    { id: 'meetings', label: meetings.length ? `Meetings (${meetings.length})` : 'Meetings' },
    { id: 'enquiries', label: messages.length + enquiries.length ? `Contact Inbox (${messages.length + enquiries.length})` : 'Contact Inbox' },
    { id: 'contact', label: 'CV & Notifications' },
    { id: 'versions', label: versions.length ? `Versions & Backup (${versions.length})` : 'Versions & Backup' },
    { id: 'security', label: 'Security & Sync' },
  ];

  const maxTrendViews = Math.max(
    1,
    ...(analytics?.dailyTrend || []).map((d) => d.pageViews)
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#0B1220] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-[#1E2E4E] bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-3 min-h-16 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#244B8F] dark:hover:text-[#C8A96A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>View Public Site</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
            <h1 className="font-display text-sm sm:text-base font-normal">
              {draft.profile.fullName || 'Ankur Mishra'} · Owner Dashboard
            </h1>
            {(hasSavedDraft || hasUnsavedDraft) && (
              <span className="hidden md:inline-block text-[11px] font-mono-tabular text-[#C8A96A]">
                {hasUnsavedDraft ? '· Unsaved Edits' : '· Draft Saved'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowLivePreview(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#243760] bg-white dark:bg-[#101A2F] text-[#0B1220] dark:text-slate-100 hover:border-[#244B8F] dark:hover:border-[#C8A96A] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#244B8F] dark:text-[#C8A96A]" />
              <span>Live Preview</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveDraft()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#243760] text-slate-700 dark:text-slate-200 hover:border-[#244B8F] dark:hover:border-[#C8A96A] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>

            {hasSavedDraft && (
              <button
                type="button"
                onClick={() => void handleDiscardDraft()}
                disabled={saving}
                title="Discard server draft and revert to live site"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Discard Draft</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleSavePublish()}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#244B8F] hover:bg-[#1D3E7A] text-white transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#C8A96A]" />
              <span>{saving ? 'Publishing...' : hasUnsavedDraft || hasSavedDraft ? 'Save & Publish*' : 'Save & Publish'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#243760] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8">
        {notice && (
          <div
            role="status"
            className={`mb-6 flex items-center gap-2.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
              notice.type === 'success'
                ? 'border-[#C8A96A]/45 bg-blue-50/70 dark:bg-[#101A2F] text-[#0B1220] dark:text-slate-100'
                : 'border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#244B8F] dark:text-[#C8A96A]" />
            <span>{notice.text}</span>
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pb-6 mb-8 border-b border-slate-200 dark:border-[#1E2E4E]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#244B8F] text-white border border-[#C8A96A]/45'
                  : 'bg-white dark:bg-[#101A2F] border border-slate-200 dark:border-[#243760] text-slate-700 dark:text-slate-300 hover:border-[#244B8F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 1. ANALYTICS DASHBOARD (GENUINE METRICS ONLY) */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <h2 className="font-display text-lg">Genuine Website Analytics</h2>
              </div>
              <button
                type="button"
                onClick={() => void loadAdminBootstrap(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`} />
                <span>Refresh Analytics</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: `This Week Visitors (Till Sun)`,
                  sub: analytics?.currentWeek?.weekLabel || 'Resets every Sunday night',
                  value: analytics?.weeklyVisitors ?? 0,
                },
                {
                  label: 'Total Visits This Week',
                  sub: 'All visits counted till week end',
                  value: analytics?.weeklyVisits ?? 0,
                },
                { label: 'All-Time Unique Visitors', value: analytics?.totalVisitors ?? 0 },
                { label: 'Daily Visitors (Today)', value: analytics?.dailyVisitors ?? 0 },
                { label: 'Monthly Visitors', value: analytics?.monthlyVisitors ?? 0 },
                { label: 'Total Page Views (All Time)', value: analytics?.totalPageViews ?? 0 },
                { label: 'Meeting Requests', value: analytics?.meetingRequestsCount ?? meetings.length },
                { label: 'Contact Submissions', value: analytics?.contactSubmissionsCount ?? messages.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-5 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#0B1221] dark:text-white mt-1.5">
                    {stat.value.toLocaleString('en-IN')}
                  </p>
                  {'sub' in stat && stat.sub && (
                    <p className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] mt-1">{stat.sub}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 14-day genuine trend */}
              <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
                <h3 className="font-display text-base mb-4">14-Day Genuine Visitor &amp; Page View Trend</h3>
                <div className="flex items-end gap-2 h-40 pt-4 border-b border-slate-200 dark:border-[#1B2845]">
                  {(analytics?.dailyTrend || []).map((day) => {
                    const heightPct = Math.round((day.pageViews / maxTrendViews) * 100);
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <span className="font-mono-tabular text-[10px] text-slate-500">
                          {day.pageViews > 0 ? day.pageViews : ''}
                        </span>
                        <div
                          title={`${day.date}: ${day.visitors} visitors, ${day.pageViews} views`}
                          style={{ height: `${Math.max(4, heightPct)}%` }}
                          className="w-full max-w-[26px] rounded-t bg-[#1D4ED8] dark:bg-[#3B82F6]"
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-mono-tabular text-slate-500 mt-2">
                  <span>{analytics?.dailyTrend?.[0]?.date || ''}</span>
                  <span>Today ({analytics?.dailyTrend?.[analytics.dailyTrend.length - 1]?.date || ''})</span>
                </div>
              </div>

              {/* Section Popularity & Services Interest */}
              <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-5">
                <div>
                  <h3 className="font-display text-base mb-3">Popular Sections (Real Views)</h3>
                  {Object.keys(analytics?.sectionViews || {}).length === 0 ? (
                    <p className="text-xs text-slate-500">No section interactions logged yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(analytics?.sectionViews || {})
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 6)
                        .map(([sec, count]) => (
                          <div key={sec} className="flex items-center justify-between text-xs">
                            <span className="capitalize text-slate-700 dark:text-slate-300">{sec}</span>
                            <span className="font-mono-tabular font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{count}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-[#1B212D]">
                  <h3 className="font-display text-base mb-2">CV Engagement &amp; Services Interest</h3>
                  <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#07090D]">
                      <span className="text-slate-500 block">Previews</span>
                      <span className="font-mono-tabular font-semibold">{analytics?.cvActions.preview ?? 0}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#07090D]">
                      <span className="text-slate-500 block">Downloads</span>
                      <span className="font-mono-tabular font-semibold">{analytics?.cvActions.download ?? 0}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#07090D]">
                      <span className="text-slate-500 block">FlipLink Opens</span>
                      <span className="font-mono-tabular font-semibold">{analytics?.cvActions.open ?? 0}</span>
                    </div>
                  </div>
                  {Object.entries(analytics?.serviceInterest || {}).map(([srv, cnt]) => (
                    <div key={srv} className="flex items-center justify-between text-xs py-1">
                      <span>{srv}</span>
                      <span className="font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">{cnt} clicks</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Core Web Vitals & Performance Telemetry */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base">Core Web Vitals (Real Visitor Speed Diagnostics)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Anonymized average performance timings recorded across visitor sessions ({analytics?.webVitals?.samples ?? 0} samples).
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#07090D] border border-slate-200 dark:border-[#1B212D]">
                  <span className="text-slate-500 block">LCP (Largest Contentful Paint)</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[#0B1221] dark:text-white mt-1 block">
                    {analytics?.webVitals?.lcpMs !== undefined ? `${analytics.webVitals.lcpMs} ms` : '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#07090D] border border-slate-200 dark:border-[#1B212D]">
                  <span className="text-slate-500 block">FCP (First Contentful Paint)</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[#0B1221] dark:text-white mt-1 block">
                    {analytics?.webVitals?.fcpMs !== undefined ? `${analytics.webVitals.fcpMs} ms` : '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#07090D] border border-slate-200 dark:border-[#1B212D]">
                  <span className="text-slate-500 block">CLS (Layout Shift)</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[#0B1221] dark:text-white mt-1 block">
                    {analytics?.webVitals?.cls !== undefined ? analytics.webVitals.cls.toFixed(3) : '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#07090D] border border-slate-200 dark:border-[#1B212D]">
                  <span className="text-slate-500 block">TTFB (Time to First Byte)</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[#0B1221] dark:text-white mt-1 block">
                    {analytics?.webVitals?.ttfbMs !== undefined ? `${analytics.webVitals.ttfbMs} ms` : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Weekly Visitor Rollover History (Resets Every Sunday Week End) */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base">Weekly Visitor Count (Resets Every Sunday)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    All visitors are counted continuously from Monday to Sunday week end, then archived and reset for the next week.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-[#1B212D] text-xs">
                {analytics?.currentWeek && (
                  <div className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        Active Week: {analytics.currentWeek.weekLabel}
                      </span>
                      <span className="ml-2 text-slate-500">
                        (Resets after {analytics.currentWeek.weekEnd})
                      </span>
                    </div>
                    <div className="font-mono-tabular font-semibold text-[#0B1221] dark:text-white">
                      {analytics.currentWeek.visitors} unique visitors · {analytics.currentWeek.totalVisits} visits
                    </div>
                  </div>
                )}
                {(analytics?.weeklyHistory || []).length === 0 ? (
                  <p className="py-3 text-slate-500">
                    Past week records will appear here automatically after Sunday week end.
                  </p>
                ) : (
                  (analytics?.weeklyHistory || []).map((w) => (
                    <div key={w.weekKey} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-slate-700 dark:text-slate-300">{w.weekLabel}</span>
                      <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                        {w.visitors} unique visitors · {w.totalVisits} visits (Completed)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 1B. PAGES & SECTIONS BUILDER */}
        {activeTab === 'builder' && (
          <AdminPageBuilder
            mode="sections"
            draft={draft}
            onUpdateDraft={updateDraft}
            uploadingKey={uploadingKey}
            onUploadMedia={async (file, key) => {
              const res = await uploadFile(file, 'media', key);
              return res?.fileUrl || null;
            }}
          />
        )}

        {/* 1C. HEADINGS & COPY EDITOR */}
        {activeTab === 'headings' && (
          <AdminPageBuilder
            mode="headings"
            draft={draft}
            onUpdateDraft={updateDraft}
          />
        )}

        {/* 1D. NAVIGATION MENU MANAGER */}
        {activeTab === 'navigation' && (
          <AdminPageBuilder
            mode="navigation"
            draft={draft}
            onUpdateDraft={updateDraft}
          />
        )}

        {/* 1E. DESIGN & THEME STUDIO */}
        {activeTab === 'design' && (
          <AdminDesignStudio
            design={draft.design || DEFAULT_PORTFOLIO.design!}
            onChange={(nextDesign) =>
              updateDraft((prev) => ({ ...prev, design: nextDesign }))
            }
          />
        )}

        {/* 1F. INTERNSHIP & AVAILABILITY MANAGER */}
        {activeTab === 'services' && (() => {
          const iu: InternshipUpdateInfo = {
            ...DEFAULT_INTERNSHIP_UPDATE,
            ...(draft.internshipUpdate || {}),
            highlights: Array.isArray(draft.internshipUpdate?.highlights)
              ? draft.internshipUpdate.highlights
              : DEFAULT_INTERNSHIP_UPDATE.highlights,
          };
          const internshipSectionVisible =
            (draft.builtInSections || []).find((s) => s.id === 'internship')?.visible ?? true;
          const updateIu = (patch: Partial<InternshipUpdateInfo>) =>
            updateDraft((prev) => ({
              ...prev,
              internshipUpdate: {
                ...DEFAULT_INTERNSHIP_UPDATE,
                ...(prev.internshipUpdate || {}),
                ...patch,
              },
            }));

          return (
          <div className="space-y-6">
            {/* Public "Where I Am Interning" Section Editor */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg">Where I Am Interning — Public Update Section</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Public section where you post updates on where you are doing your internship. Shows &ldquo;Soon available for internship&rdquo; until you add your internship details and uncheck Coming Soon Mode.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={internshipSectionVisible}
                    onChange={(e) => {
                      const visible = e.target.checked;
                      updateDraft((prev) => ({
                        ...prev,
                        builtInSections: (prev.builtInSections || []).map((s) =>
                          s.id === 'internship' ? { ...s, visible } : s
                        ),
                      }));
                    }}
                  />
                  <span>Show &ldquo;Where I Am Interning&rdquo; section on public website</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={iu.comingSoon !== false}
                    onChange={(e) => updateIu({ comingSoon: e.target.checked })}
                  />
                  <span>Notice Mode (shows &ldquo;Soon available for internship&rdquo; until you publish details)</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Status / Eyebrow Label</label>
                  <input
                    type="text"
                    value={iu.badgeLabel}
                    onChange={(e) => updateIu({ badgeLabel: e.target.value })}
                    placeholder="Internship Update"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Card Headline (e.g. Soon available for internship)</label>
                  <input
                    type="text"
                    value={iu.heading}
                    onChange={(e) => updateIu({ heading: e.target.value })}
                    placeholder="Soon available for internship"
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Coming Soon / Section Message</label>
                  <textarea
                    rows={2}
                    value={iu.description}
                    onChange={(e) => updateIu({ description: e.target.value })}
                    placeholder="I will share live updates on where I am doing my internship..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-[#1B212D] space-y-4">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Live Internship Details (shown publicly when Coming Soon Mode is unchecked)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Company / Organization</label>
                    <input
                      type="text"
                      value={iu.organization}
                      onChange={(e) => updateIu({ organization: e.target.value })}
                      placeholder="e.g. Acme Strategy Advisors"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Role / Department</label>
                    <input
                      type="text"
                      value={iu.role}
                      onChange={(e) => updateIu({ role: e.target.value })}
                      placeholder="e.g. Strategy & Research Intern"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Duration / Period</label>
                    <input
                      type="text"
                      value={iu.period}
                      onChange={(e) => updateIu({ period: e.target.value })}
                      placeholder="e.g. May 2027 – July 2027"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location / Mode</label>
                    <input
                      type="text"
                      value={iu.location}
                      onChange={(e) => updateIu({ location: e.target.value })}
                      placeholder="e.g. Mumbai / Remote"
                      className={inputClass}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Internship Work Summary</label>
                    <textarea
                      rows={3}
                      value={iu.summary}
                      onChange={(e) => updateIu({ summary: e.target.value })}
                      placeholder="Describe your responsibilities, projects, and learnings..."
                      className={inputClass}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Key Takeaways / Highlights (one per line)</label>
                    <textarea
                      rows={3}
                      value={(iu.highlights || []).join('\n')}
                      onChange={(e) =>
                        updateIu({
                          highlights: e.target.value.split('\n').map((s) => s.trim()),
                        })
                      }
                      placeholder="Market research and competitor benchmarking&#10;Built executive strategy deck for senior leadership"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg">Internship Availability &amp; Tracks (Admin Private)</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Managed privately inside Admin Dashboard. Public visibility is turned off by default unless checked below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: ServiceItem = {
                      id: `srv_${Date.now()}`,
                      title: 'New Opportunity / Track',
                      subtitle: 'Strategy & Research',
                      description: 'Describe role focus, projects, or advisory scope.',
                      duration: 'Flexible',
                      price: 'Custom Scope',
                      deliverables: ['Structured Research Brief', 'Executive Presentation Deck'],
                      ctaLabel: 'Book a Meeting',
                      published: false,
                    };
                    updateDraft((prev) => ({
                      ...prev,
                      services: [...(prev.services || []), next],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Highlight</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.showServicesSection)}
                    onChange={(e) => {
                      const visible = e.target.checked;
                      updateDraft((prev) => ({
                        ...prev,
                        showServicesSection: visible,
                        builtInSections: (prev.builtInSections || []).map((s) =>
                          s.id === 'services' ? { ...s, visible } : s
                        ),
                      }));
                    }}
                  />
                  <span>Show &ldquo;Soon available for internship&rdquo; section publicly</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.servicesComingSoon)}
                    onChange={(e) =>
                      updateDraft((prev) => ({ ...prev, servicesComingSoon: e.target.checked }))
                    }
                  />
                  <span>Show &ldquo;Soon available for internship&rdquo; notice card</span>
                </label>
              </div>
            </div>

            <div className="space-y-4">
              {(draft.services || []).map((srv) => (
                <div
                  key={srv.id}
                  className="p-5 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={srv.published}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            services: prev.services.map((x) =>
                              x.id === srv.id ? { ...x, published: e.target.checked } : x
                            ),
                          }))
                        }
                      />
                      <span>{srv.published ? 'Published (Visible when live)' : 'Draft / Hidden'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.filter((x) => x.id !== srv.id),
                        }))
                      }
                      className="text-xs text-rose-500 cursor-pointer"
                    >
                      Remove Service
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={srv.title}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Service Title"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={srv.subtitle}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, subtitle: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Category / Subtitle"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={srv.price || ''}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, price: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Pricing (e.g. ₹2,500 / Custom)"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={srv.duration}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, duration: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Duration / Timeline"
                      className={inputClass}
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={srv.description}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        services: prev.services.map((x) =>
                          x.id === srv.id ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Service description"
                    className={inputClass}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <textarea
                      rows={2}
                      value={(srv.deliverables || []).join('\n')}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id
                              ? { ...x, deliverables: e.target.value.split('\n') }
                              : x
                          ),
                        }))
                      }
                      placeholder="Deliverables (one per line)"
                      className={`${inputClass} sm:col-span-2`}
                    />
                    <input
                      type="text"
                      value={srv.ctaLabel || 'Hire Me'}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          services: prev.services.map((x) =>
                            x.id === srv.id ? { ...x, ctaLabel: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Button Label (e.g. Hire Me)"
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          );
        })()}

        {/* 1B. EMAIL MANAGEMENT SYSTEM (GMAIL OAUTH + COMPOSE/REPLY/FORWARD + HISTORY) */}
        {activeTab === 'emails' && (
          <EmailManagementPanel
            ownerEmail={ownerEmail || draft.contact.email || 'ankurmishrastudent@gmail.com'}
            getAuthHeaders={getAuthHeaders}
            onUnauthorized={() => setAuthenticated(false)}
            emailHistory={emailHistory}
            onEmailHistoryChange={setEmailHistory}
            emailStatus={emailStatus}
            onRefreshStatus={() => void refreshEmailStatus()}
            messages={messages}
            enquiries={enquiries}
            meetings={meetings}
            prefillDraft={emailPrefill}
            onClearPrefill={() => setEmailPrefill(null)}
          />
        )}

        {/* 1C. NEWSLETTER & SUBSCRIBER MANAGEMENT SYSTEM */}
        {activeTab === 'newsletter' && (
          <NewsletterManagementPanel
            ownerEmail={ownerEmail || draft.contact.email || 'ankurmishrastudent@gmail.com'}
            portfolio={draft}
            getAuthHeaders={getAuthHeaders}
            onUnauthorized={() => setAuthenticated(false)}
            subscribers={newsletter}
            onSubscribersChange={setNewsletter}
            campaigns={newsletterCampaigns}
            onCampaignsChange={setNewsletterCampaigns}
            emailHistory={emailHistory}
            onEmailHistoryChange={setEmailHistory}
            emailStatus={emailStatus}
            onRefreshStatus={() => void refreshEmailStatus()}
          />
        )}

        {/* 2. CONTACT INBOX + JOB/OPPORTUNITY ENQUIRIES + CSV EXPORT */}
        {activeTab === 'enquiries' && (
          <div className="space-y-8">
            {enquiries.length > 0 && (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div className="flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <h2 className="font-display text-base">
                      Job &amp; Opportunity Enquiries ({enquiries.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportEnquiriesCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Enquiry Records (CSV)</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{enq.enquiryType}</span>
                          <span>·</span>
                          <strong className="text-slate-900 dark:text-white">{enq.fullName}</strong>
                          {enq.company && <span>({enq.company})</span>}
                          <span>·</span>
                          <span>{enq.email}</span>
                          {enq.phone && <span>· {enq.phone}</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openEmailAction({
                                mode: 'reply',
                                to: enq.email,
                                subject: `Re: ${enq.enquiryType} — ${enq.serviceRequired}`,
                                body: `\n\n--- On ${new Date(enq.createdAt).toLocaleString()}, ${enq.fullName} submitted ---\n${enq.projectDescription}`,
                                relatedId: enq.id,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                          >
                            <Reply className="w-3 h-3" /> Reply
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openEmailAction({
                                mode: 'forward',
                                to: '',
                                subject: `Fwd: ${enq.enquiryType} from ${enq.fullName}`,
                                body: `---------- Forwarded Job / Opportunity Enquiry ----------\nFrom: ${enq.fullName} <${enq.email}>\nCompany: ${enq.company || 'N/A'}\nRole / Area: ${enq.serviceRequired}\n\n${enq.projectDescription}`,
                                relatedId: enq.id,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
                          >
                            <Forward className="w-3 h-3" /> Forward
                          </button>
                          <select
                            value={enq.status}
                            onChange={async (e) => {
                              const status = e.target.value as HireEnquiry['status'];
                              try {
                                const res = await fetch(`/api/admin/enquiries/${enq.id}`, {
                                  method: 'PATCH',
                                  credentials: 'include',
                                  headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                                  body: JSON.stringify({ status }),
                                });
                                if (res.status === 401) {
                                  setAuthenticated(false);
                                  return;
                                }
                                if (!res.ok) {
                                  setNotice({ type: 'error', text: 'Could not update enquiry status.' });
                                  return;
                                }
                                setEnquiries((prev) =>
                                  prev.map((x) => (x.id === enq.id ? { ...x, status } : x))
                                );
                              } catch {
                                setNotice({ type: 'error', text: 'Network error updating enquiry status.' });
                              }
                            }}
                            className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-[#232A38] bg-slate-50 dark:bg-[#07090D]"
                          >
                            <option value="new">New</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await fetch(`/api/admin/enquiries/${enq.id}`, {
                                  method: 'DELETE',
                                  credentials: 'include',
                                  headers: getAuthHeaders(),
                                });
                                if (res.status === 401) {
                                  setAuthenticated(false);
                                  return;
                                }
                                if (!res.ok) {
                                  setNotice({ type: 'error', text: 'Could not delete enquiry.' });
                                  return;
                                }
                                setEnquiries((prev) => prev.filter((x) => x.id !== enq.id));
                              } catch {
                                setNotice({ type: 'error', text: 'Network error deleting enquiry.' });
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(enq.createdAt).toLocaleString()} · Role/Track: {enq.serviceRequired}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                        {enq.projectDescription}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
              <h2 className="font-display text-base mb-4">Direct Contact Form Inbox ({messages.length})</h2>
              {messages.length === 0 ? (
                <p className="text-sm text-slate-500">No direct contact messages yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                  {messages.map((msg) => (
                    <div key={msg.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">
                          <strong className="text-slate-900 dark:text-white">{msg.name}</strong> · {msg.email} · {new Date(msg.createdAt).toLocaleString()}
                        </p>
                        <p className="text-sm font-medium mt-1">{msg.subject}</p>
                        <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap mt-1">{msg.message}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openEmailAction({
                              mode: 'reply',
                              to: msg.email,
                              subject: `Re: ${msg.subject}`,
                              body: `\n\n--- On ${new Date(msg.createdAt).toLocaleString()}, ${msg.name} wrote ---\n${msg.message}`,
                              relatedId: msg.id,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" /> Reply via Gmail
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openEmailAction({
                              mode: 'forward',
                              to: '',
                              subject: `Fwd: ${msg.subject}`,
                              body: `---------- Forwarded message ----------\nFrom: ${msg.name} <${msg.email}>\nDate: ${new Date(msg.createdAt).toLocaleString()}\nSubject: ${msg.subject}\n\n${msg.message}`,
                              relatedId: msg.id,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
                        >
                          <Forward className="w-3.5 h-3.5" /> Forward
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await fetch(`/api/admin/messages/${msg.id}`, {
                                method: 'DELETE',
                                credentials: 'include',
                                headers: getAuthHeaders(),
                              });
                              if (res.status === 401) {
                                setAuthenticated(false);
                                return;
                              }
                              if (!res.ok) {
                                setNotice({ type: 'error', text: 'Could not delete contact message.' });
                                return;
                              }
                              setMessages((prev) => prev.filter((x) => x.id !== msg.id));
                            } catch {
                              setNotice({ type: 'error', text: 'Network error deleting message.' });
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. MEETING REQUESTS */}
        {activeTab === 'meetings' && (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
            <div className="flex items-center gap-2 mb-5">
              <Calendar className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <h2 className="font-display text-base">Requested Meetings ({meetings.length})</h2>
            </div>
            {meetings.length === 0 ? (
              <p className="text-sm text-slate-500">No meeting requests yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                {meetings.map((m) => (
                  <div key={m.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        <strong className="text-slate-900 dark:text-white">{m.name}</strong> ({m.email}) · Date: <strong>{m.preferredDate}</strong> · Time: <strong>{m.preferredTime}</strong>
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-1.5">{m.meetingPurpose}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openEmailAction({
                            mode: 'reply',
                            to: m.email,
                            subject: `Re: Meeting Request (${m.preferredDate} at ${m.preferredTime})`,
                            body: `Hi ${m.name},\n\nThank you for requesting a meeting on ${m.preferredDate} at ${m.preferredTime}.\n\n\n--- Requested Agenda ---\n${m.meetingPurpose}`,
                            relatedId: m.id,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                      >
                        <Reply className="w-3 h-3" /> Reply
                      </button>
                      <select
                        value={m.status}
                        onChange={async (e) => {
                          const status = e.target.value as MeetingRequest['status'];
                          try {
                            const res = await fetch(`/api/admin/meetings/${m.id}`, {
                              method: 'PATCH',
                              credentials: 'include',
                              headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ status }),
                            });
                            if (res.status === 401) {
                              setAuthenticated(false);
                              return;
                            }
                            if (!res.ok) {
                              setNotice({ type: 'error', text: 'Could not update meeting status.' });
                              return;
                            }
                            setMeetings((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, status } : x))
                            );
                          } catch {
                            setNotice({ type: 'error', text: 'Network error updating meeting.' });
                          }
                        }}
                        className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-[#232A38] bg-slate-50 dark:bg-[#07090D]"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/admin/meetings/${m.id}`, {
                              method: 'DELETE',
                              credentials: 'include',
                              headers: getAuthHeaders(),
                            });
                            if (res.status === 401) {
                              setAuthenticated(false);
                              return;
                            }
                            if (!res.ok) {
                              setNotice({ type: 'error', text: 'Could not delete meeting request.' });
                              return;
                            }
                            setMeetings((prev) => prev.filter((x) => x.id !== m.id));
                          } catch {
                            setNotice({ type: 'error', text: 'Network error deleting meeting.' });
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. COMMENTS, AI MODERATION, APPEALS & OFFENDER BLOCKER */}
        {activeTab === 'testimonials' && (() => {
          const refreshModeration = async () => {
            try {
              const res = await fetch('/api/admin/moderation', {
                credentials: 'include',
                headers: getAuthHeaders(),
              });
              if (res.status === 401) {
                setAuthenticated(false);
                return;
              }
              if (!res.ok) return;
              const data = (await res.json()) as {
                testimonials?: TestimonialItem[];
                commentReports?: CommentReportItem[];
                moderationLogs?: ModerationLogEntry[];
                blockedOffenders?: BlockedOffender[];
              };
              if (Array.isArray(data.testimonials)) setTestimonials(data.testimonials);
              if (Array.isArray(data.commentReports)) setCommentReports(data.commentReports);
              if (Array.isArray(data.moderationLogs)) setModerationLogs(data.moderationLogs);
              if (Array.isArray(data.blockedOffenders)) setBlockedOffenders(data.blockedOffenders);
            } catch {
              setNotice({ type: 'error', text: 'Failed to refresh moderation records.' });
            }
          };

          const updateTestimonialStatus = async (
            id: string,
            nextStatus: 'approved' | 'rejected' | 'pending' | 'flagged'
          ) => {
            try {
              const res = await fetch(`/api/admin/testimonials/${id}`, {
                method: 'PATCH',
                credentials: 'include',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({ status: nextStatus }),
              });
              if (res.status === 401) {
                setAuthenticated(false);
                return;
              }
              if (!res.ok) {
                setNotice({ type: 'error', text: 'Could not update comment status.' });
                return;
              }
              await refreshModeration();
              setNotice({ type: 'success', text: `Comment marked as ${nextStatus}.` });
            } catch {
              setNotice({ type: 'error', text: 'Network error updating comment status.' });
            }
          };

          const blockActor = async (clientHash: string | undefined, reason: string) => {
            if (!clientHash) {
              setNotice({ type: 'error', text: 'No actor signature available for this comment.' });
              return;
            }
            try {
              const res = await fetch('/api/admin/moderation/block', {
                method: 'POST',
                credentials: 'include',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({ clientHash, reason, permanent: true }),
              });
              if (res.status === 401) {
                setAuthenticated(false);
                return;
              }
              if (!res.ok) {
                setNotice({ type: 'error', text: 'Failed to block repeat offender.' });
                return;
              }
              await refreshModeration();
              setNotice({ type: 'success', text: 'Offender signature blocked from submitting comments.' });
            } catch {
              setNotice({ type: 'error', text: 'Network error while blocking offender.' });
            }
          };

          const filteredTestimonials =
            commentFilter === 'all'
              ? testimonials
              : testimonials.filter((item) => item.status === commentFilter);

          return (
            <div className="space-y-6">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#244B8F] dark:text-[#C8A96A]" />
                      <h2 className="font-display text-lg">Comments, AI Anti-Abuse &amp; Moderation Center</h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Automated English/Hindi/Hinglish abuse screening holds toxic or malicious comments before publication while welcoming constructive feedback and appeals.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshModeration()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#243760] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Moderation</span>
                  </button>
                </div>

                {/* Moderation sub-navigation */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-[#1B2845] pb-3">
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('comments')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      moderationSubTab === 'comments'
                        ? 'bg-[#244B8F] text-white'
                        : 'border border-slate-200 dark:border-[#243760] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Submitted Comments ({testimonials.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('reports')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      moderationSubTab === 'reports'
                        ? 'bg-[#244B8F] text-white'
                        : 'border border-slate-200 dark:border-[#243760] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    User Reports ({openReportsCount > 0 ? `${openReportsCount} open / ${commentReports.length}` : commentReports.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('logs')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      moderationSubTab === 'logs'
                        ? 'bg-[#244B8F] text-white'
                        : 'border border-slate-200 dark:border-[#243760] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Moderation Audit Logs ({moderationLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('blocked')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      moderationSubTab === 'blocked'
                        ? 'bg-[#244B8F] text-white'
                        : 'border border-slate-200 dark:border-[#243760] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Blocked Offenders ({blockedOffenders.length})
                  </button>
                </div>

                {moderationSubTab === 'comments' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'appealed', 'pending', 'flagged', 'approved', 'rejected'] as const).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setCommentFilter(st)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md capitalize cursor-pointer ${
                              commentFilter === st
                                ? 'bg-[#C8A96A] text-[#0B1220] font-semibold'
                                : 'bg-slate-100 dark:bg-[#101A2F] text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>

                    {filteredTestimonials.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">
                        No comments in this moderation view.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                        {filteredTestimonials.map((t) => {
                          const isApproved = t.status === 'approved';
                          const isFlagged = t.status === 'flagged' || t.status === 'rejected';
                          const isAppealed = t.status === 'appealed';
                          return (
                            <div
                              key={t.id}
                              className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                            >
                              <div className="max-w-2xl space-y-2">
                                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                                  <strong className="text-slate-900 dark:text-white">
                                    {t.authorName}
                                  </strong>
                                  <span>
                                    {t.authorRole}
                                    {t.organization ? ` (${t.organization})` : ''}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular uppercase font-semibold ${
                                      isApproved
                                        ? 'bg-blue-500/15 text-[#244B8F] dark:text-[#60A5FA]'
                                        : isAppealed
                                          ? 'bg-amber-500/20 text-amber-700 dark:text-[#C8A96A]'
                                          : isFlagged
                                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                            : 'bg-slate-200 dark:bg-[#1E2E4E] text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {t.status}
                                  </span>
                                </p>
                                <p className="text-sm italic text-slate-700 dark:text-slate-200">
                                  &ldquo;{t.quote}&rdquo;
                                </p>

                                {t.moderation && (t.moderation.autoFlagged || t.moderation.reason) && (
                                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#101A2F] border border-slate-200 dark:border-[#1E2E4E] text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                                    <p className="flex items-center gap-1.5 font-medium">
                                      <Flag className="w-3 h-3 text-[#C8A96A]" />
                                      <span>
                                        AI Screen ({t.moderation.severity}): {t.moderation.reason}
                                      </span>
                                    </p>
                                    {t.moderation.categories.length > 0 && (
                                      <p className="font-mono-tabular text-[10px] text-slate-500">
                                        Categories: {t.moderation.categories.join(', ')}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {t.moderation?.appealText && (
                                  <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-[#161D31] border border-amber-500/35 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                                    <p className="font-semibold flex items-center gap-1.5 text-amber-700 dark:text-[#C8A96A]">
                                      <Scale className="w-3.5 h-3.5" />
                                      <span>Visitor Moderation Appeal:</span>
                                    </p>
                                    <p>&ldquo;{t.moderation.appealText}&rdquo;</p>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {t.status !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => void updateTestimonialStatus(t.id, 'approved')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#244B8F] text-white cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5 text-[#C8A96A]" />
                                    <span>Approve</span>
                                  </button>
                                )}
                                {t.status !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => void updateTestimonialStatus(t.id, 'rejected')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#243760] text-slate-700 dark:text-slate-300 hover:border-rose-500 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                    <span>Reject</span>
                                  </button>
                                )}
                                {t.moderation?.clientHash && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void blockActor(
                                        t.moderation?.clientHash,
                                        t.moderation?.reason || 'Abusive or repeat spam comment'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Block Offender</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  aria-label={`Delete comment by ${t.authorName}`}
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`/api/admin/testimonials/${t.id}`, {
                                        method: 'DELETE',
                                        credentials: 'include',
                                        headers: getAuthHeaders(),
                                      });
                                      if (res.status === 401) {
                                        setAuthenticated(false);
                                        return;
                                      }
                                      if (!res.ok) {
                                        setNotice({ type: 'error', text: 'Could not remove comment.' });
                                        return;
                                      }
                                      await refreshModeration();
                                    } catch {
                                      setNotice({ type: 'error', text: 'Network error removing comment.' });
                                    }
                                  }}
                                  className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {moderationSubTab === 'reports' && (
                  <div className="space-y-3">
                    {commentReports.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">
                        No visitor comment reports submitted yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                        {commentReports.map((rep) => {
                          const handleReportAction = async (
                            action: 'dismiss' | 'reject_comment' | 'delete_comment' | 'mark_reviewed'
                          ) => {
                            try {
                              const res = await fetch(`/api/admin/reports/${rep.id}`, {
                                method: 'PATCH',
                                credentials: 'include',
                                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                                body: JSON.stringify({ action }),
                              });
                              if (res.status === 401) {
                                setAuthenticated(false);
                                return;
                              }
                              if (!res.ok) {
                                setNotice({ type: 'error', text: 'Could not update report.' });
                                return;
                              }
                              await refreshModeration();
                              setNotice({ type: 'success', text: 'Report decision applied.' });
                            } catch {
                              setNotice({ type: 'error', text: 'Network error updating report.' });
                            }
                          };

                          return (
                            <div
                              key={rep.id}
                              className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4 text-xs"
                            >
                              <div className="max-w-2xl space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-slate-900 dark:text-white">
                                    Reported Comment by {rep.commentAuthor}
                                  </strong>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular uppercase font-semibold ${
                                      rep.status === 'open'
                                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                        : 'bg-slate-200 dark:bg-[#1E2E4E] text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {rep.status}
                                  </span>
                                  <span className="font-mono-tabular text-[11px] text-slate-500">
                                    Reason: {rep.reason}
                                  </span>
                                </div>
                                <p className="italic text-slate-600 dark:text-slate-300">
                                  &ldquo;{rep.commentExcerpt}&rdquo;
                                </p>
                                {rep.details && (
                                  <p className="text-slate-600 dark:text-slate-400">
                                    Reporter note: {rep.details}
                                  </p>
                                )}
                                <p className="font-mono-tabular text-[11px] text-slate-400">
                                  Reported on {new Date(rep.createdAt).toLocaleString('en-IN')}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {rep.status === 'open' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleReportAction('reject_comment')}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-500/40 text-amber-700 dark:text-[#C8A96A] cursor-pointer"
                                    >
                                      <span>Reject Comment</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleReportAction('delete_comment')}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 cursor-pointer"
                                    >
                                      <span>Delete Comment</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleReportAction('dismiss')}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#243760] text-slate-600 dark:text-slate-300 cursor-pointer"
                                    >
                                      <span>Dismiss</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  aria-label="Delete report entry"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`/api/admin/reports/${rep.id}`, {
                                        method: 'DELETE',
                                        credentials: 'include',
                                        headers: getAuthHeaders(),
                                      });
                                      if (!res.ok) return;
                                      await refreshModeration();
                                    } catch {
                                      // ignore
                                    }
                                  }}
                                  className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {moderationSubTab === 'logs' && (
                  <div className="space-y-3">
                    {moderationLogs.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">No moderation audit events logged yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#1B212D] text-xs">
                        {moderationLogs.slice(0, 60).map((log) => (
                          <div key={log.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 max-w-2xl">
                              <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                                <span className="font-semibold text-[#0B1220] dark:text-white">
                                  {log.decision.toUpperCase()}
                                </span>
                                <span className="text-slate-500">· {log.maskedActor}</span>
                                <span className="text-slate-500">· {log.authorName}</span>
                                <span className="text-[#244B8F] dark:text-[#C8A96A]">[{log.source}]</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-300">{log.reason}</p>
                              {log.excerpt && (
                                <p className="italic text-slate-500 truncate">&ldquo;{log.excerpt}&rdquo;</p>
                              )}
                            </div>
                            <span className="text-[11px] font-mono-tabular text-slate-400">
                              {new Date(log.createdAt).toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {moderationSubTab === 'blocked' && (
                  <div className="space-y-3">
                    {blockedOffenders.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">No repeat offenders currently blocked.</p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#1B212D] text-xs">
                        {blockedOffenders.map((b) => (
                          <div key={b.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <p className="font-semibold text-[#0B1220] dark:text-white flex items-center gap-2">
                                <ShieldAlert className="w-4 h-4 text-rose-500" />
                                <span>{b.maskedActor}</span>
                                <span className="font-mono-tabular text-[11px] text-slate-500">
                                  Strikes: {b.strikes} · {b.permanent ? 'Permanent' : 'Temporary'}
                                </span>
                              </p>
                              <p className="text-slate-600 dark:text-slate-300">{b.reason}</p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/admin/moderation/block/${b.id}`, {
                                    method: 'DELETE',
                                    credentials: 'include',
                                    headers: getAuthHeaders(),
                                  });
                                  if (!res.ok) {
                                    setNotice({ type: 'error', text: 'Could not unblock actor.' });
                                    return;
                                  }
                                  await refreshModeration();
                                  setNotice({ type: 'success', text: 'Actor signature unblocked.' });
                                } catch {
                                  setNotice({ type: 'error', text: 'Network error unblocking actor.' });
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#243760] hover:border-[#244B8F] cursor-pointer"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Unblock</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 6. HOMEPAGE, PHOTO & AVAILABILITY STATUS */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
              <h2 className="font-display text-base">Profile Photograph</h2>
              {sanitizeUrl(draft.profile.photoUrl, '') ? (
                <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E2430]">
                  <img src={sanitizeUrl(draft.profile.photoUrl, '')} alt={draft.profile.fullName} className="w-full h-full object-cover object-top" />
                </div>
              ) : (
                <div className="py-10 px-4 rounded-xl border border-dashed border-slate-300 dark:border-[#242C3D] text-center text-xs text-slate-500">
                  No custom photo uploaded (clean AM crest displayed).
                </div>
              )}
              <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-[#232A38] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === 'avatar' ? 'Uploading...' : 'Upload Photo'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="sr-only" />
              </label>
              {draft.profile.photoUrl && (
                <button
                  type="button"
                  onClick={() => updateDraft((p) => ({ ...p, profile: { ...p.profile, photoUrl: '' } }))}
                  className="w-full py-2 text-xs text-rose-600 cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
            </div>

            <div className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
              <h2 className="font-display text-base">Homepage Identity &amp; Availability</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Full Name (syncs Navbar, Contact, Resume &amp; Footer)</label>
                  <input
                    type="text"
                    value={draft.profile.fullName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      updateDraft((prev) => {
                        const oldName = prev.profile.fullName || '';
                        const shouldSyncBrand =
                          !prev.navigation?.brandLabel || prev.navigation.brandLabel === oldName;
                        const currentCopy = prev.footerContent?.copyrightText || '';
                        const nextCopy =
                          oldName && currentCopy.includes(oldName)
                            ? currentCopy.replace(oldName, nextName)
                            : currentCopy;
                        return {
                          ...prev,
                          profile: { ...prev.profile, fullName: nextName },
                          contact: { ...prev.contact, name: nextName },
                          navigation: prev.navigation
                            ? {
                                ...prev.navigation,
                                brandLabel: shouldSyncBrand ? nextName : prev.navigation.brandLabel,
                              }
                            : prev.navigation,
                          footerContent: prev.footerContent
                            ? { ...prev.footerContent, copyrightText: nextCopy }
                            : prev.footerContent,
                          builtInSections: (prev.builtInSections || []).map((s) =>
                            s.id === 'resume' && oldName && s.subtitle.includes(oldName)
                              ? { ...s, subtitle: s.subtitle.replace(oldName, nextName) }
                              : s
                          ),
                        };
                      });
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Availability Status (syncs Hero &amp; Summary Card)</label>
                  <input
                    type="text"
                    value={draft.profile.availabilityStatus || ''}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      updateDraft((prev) => {
                        const oldStatus = prev.profile.availabilityStatus || '';
                        return {
                          ...prev,
                          profile: { ...prev.profile, availabilityStatus: nextStatus },
                          heroContent: prev.heroContent
                            ? {
                                ...prev.heroContent,
                                summaryCards: (prev.heroContent.summaryCards || []).map((card) =>
                                  card.id === 'sum-availability' &&
                                  (!oldStatus || card.title === oldStatus)
                                    ? { ...card, title: nextStatus }
                                    : card
                                ),
                              }
                            : prev.heroContent,
                        };
                      });
                    }}
                    placeholder="Soon available for internship"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Headline</label>
                  <input
                    type="text"
                    value={draft.profile.headline}
                    onChange={(e) => {
                      const nextHeadline = e.target.value;
                      updateDraft((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, headline: nextHeadline },
                      }));
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Institution</label>
                  <input
                    type="text"
                    value={draft.profile.institution}
                    onChange={(e) => {
                      const nextInst = e.target.value;
                      updateDraft((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, institution: nextInst },
                      }));
                    }}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Tagline</label>
                <input
                  type="text"
                  value={draft.profile.tagline}
                  onChange={(e) => updateDraft({ ...draft, profile: { ...draft.profile, tagline: e.target.value } })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Introduction</label>
                <textarea
                  rows={3}
                  value={draft.profile.introduction}
                  onChange={(e) => updateDraft({ ...draft, profile: { ...draft.profile, introduction: e.target.value } })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Career Objectives</label>
                <textarea
                  rows={2}
                  value={draft.profile.careerObjectives || ''}
                  onChange={(e) => updateDraft({ ...draft, profile: { ...draft.profile, careerObjectives: e.target.value } })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Portrait Caption</label>
                  <input
                    type="text"
                    value={draft.profile.photoCaption || ''}
                    onChange={(e) => updateDraft({ ...draft, profile: { ...draft.profile, photoCaption: e.target.value } })}
                    className={inputClass}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.profile.showGreetingClock !== false}
                      onChange={(e) =>
                        updateDraft({ ...draft, profile: { ...draft.profile, showGreetingClock: e.target.checked } })
                      }
                    />
                    <span>Show IST Greeting &amp; Clock in Hero</span>
                  </label>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Hero Professional Highlights (One per line)
                  </label>
                </div>
                <textarea
                  rows={4}
                  value={(draft.profile.highlights || []).join('\n')}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      profile: { ...draft.profile, highlights: e.target.value.split('\n') },
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* 7. ABOUT ME */}
        {activeTab === 'about' && (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-5">
            <h2 className="font-display text-base">About Me Content</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Section Heading</label>
                <input
                  type="text"
                  value={draft.about.heading}
                  onChange={(e) => {
                    const nextHeading = e.target.value;
                    updateDraft((prev) => ({
                      ...prev,
                      about: { ...prev.about, heading: nextHeading },
                      builtInSections: (prev.builtInSections || []).map((sec) =>
                        sec.id === 'about' ? { ...sec, title: nextHeading } : sec
                      ),
                    }));
                  }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Lead Quote</label>
                <input
                  type="text"
                  value={draft.about.leadQuote}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      about: { ...prev.about, leadQuote: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Career Interests &amp; Goals</label>
              <input
                type="text"
                value={draft.about.careerInterests || ''}
                onChange={(e) => updateDraft({ ...draft, about: { ...draft.about, careerInterests: e.target.value } })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Personal Vision</label>
                <textarea
                  rows={3}
                  value={draft.about.vision || ''}
                  onChange={(e) => updateDraft({ ...draft, about: { ...draft.about, vision: e.target.value } })}
                  className={inputClass}
                  placeholder="Long-term personal vision..."
                />
              </div>
              <div>
                <label className={labelClass}>Personal Mission</label>
                <textarea
                  rows={3}
                  value={draft.about.mission || ''}
                  onChange={(e) => updateDraft({ ...draft, about: { ...draft.about, mission: e.target.value } })}
                  className={inputClass}
                  placeholder="Daily operating mission..."
                />
              </div>
              <div>
                <label className={labelClass}>Leadership Philosophy</label>
                <textarea
                  rows={3}
                  value={draft.about.philosophy || ''}
                  onChange={(e) => updateDraft({ ...draft, about: { ...draft.about, philosophy: e.target.value } })}
                  className={inputClass}
                  placeholder="Guiding philosophy & thinking principles..."
                />
              </div>
              <div>
                <label className={labelClass}>Core Values (one per line)</label>
                <textarea
                  rows={3}
                  value={(draft.about.values || []).join('\n')}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      about: {
                        ...draft.about,
                        values: e.target.value.split('\n'),
                      },
                    })
                  }
                  className={inputClass}
                  placeholder="Integrity & Accountability"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={labelClass}>Biography Paragraphs</label>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft({
                      ...draft,
                      about: { ...draft.about, paragraphs: [...draft.about.paragraphs, ''] },
                    })
                  }
                  className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer"
                >
                  + Add Paragraph
                </button>
              </div>
              {draft.about.paragraphs.map((p, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <textarea
                    rows={3}
                    value={p}
                    onChange={(e) => {
                      const next = [...draft.about.paragraphs];
                      next[idx] = e.target.value;
                      updateDraft({ ...draft, about: { ...draft.about, paragraphs: next } });
                    }}
                    className={inputClass}
                  />
                  {draft.about.paragraphs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          about: {
                            ...draft.about,
                            paragraphs: draft.about.paragraphs.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-2 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Professional Strengths (one per line)</label>
                <textarea
                  rows={4}
                  value={(draft.about.strengths || []).join('\n')}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      about: { ...draft.about, strengths: e.target.value.split('\n') },
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Areas of Expertise (one per line)</label>
                <textarea
                  rows={4}
                  value={(draft.about.expertiseAreas || []).join('\n')}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      about: { ...draft.about, expertiseAreas: e.target.value.split('\n') },
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* 8. EDUCATION, SKILLS & LEADERSHIP */}
        {activeTab === 'education' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base">Education Timeline</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: EducationItem = {
                      id: `edu_${Date.now()}`,
                      institution: 'Institution Name',
                      degree: 'Degree / Course',
                      period: '2026 – Present',
                      location: 'City',
                      details: '',
                    };
                    updateDraft({ ...draft, education: [next, ...draft.education] });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>
              {draft.education.map((edu) => (
                <div key={edu.id} className="p-5 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => updateDraft({ ...draft, education: draft.education.map((x) => x.id === edu.id ? { ...x, institution: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Institution"
                  />
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => updateDraft({ ...draft, education: draft.education.map((x) => x.id === edu.id ? { ...x, degree: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Degree"
                  />
                  <input
                    type="text"
                    value={edu.period}
                    onChange={(e) => updateDraft({ ...draft, education: draft.education.map((x) => x.id === edu.id ? { ...x, period: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Period"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={edu.location}
                      onChange={(e) => updateDraft({ ...draft, education: draft.education.map((x) => x.id === edu.id ? { ...x, location: e.target.value } : x) })}
                      className={inputClass}
                      placeholder="Location"
                    />
                    <button
                      type="button"
                      onClick={() => updateDraft({ ...draft, education: draft.education.filter((x) => x.id !== edu.id) })}
                      className="p-2 text-rose-500 cursor-pointer"
                      aria-label={`Delete ${edu.degree || 'education'}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={edu.details || ''}
                    onChange={(e) => updateDraft({ ...draft, education: draft.education.map((x) => x.id === edu.id ? { ...x, details: e.target.value } : x) })}
                    className={`${inputClass} sm:col-span-2 resize-y`}
                    placeholder="Program details, coursework highlights, or academic focus"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base">Skills ({draft.skills.length})</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: SkillItem = {
                      id: `skill_${Date.now()}`,
                      name: 'New Skill',
                      category: 'Management & Strategy',
                      focus: 'Concise practical summary',
                    };
                    updateDraft({ ...draft, skills: [...draft.skills, next] });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Skill
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draft.skills.map((sk) => (
                  <div key={sk.id} className="p-4 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={sk.name}
                        onChange={(e) => updateDraft({ ...draft, skills: draft.skills.map((x) => x.id === sk.id ? { ...x, name: e.target.value } : x) })}
                        className={inputClass}
                      />
                      <select
                        value={sk.category}
                        onChange={(e) => updateDraft({ ...draft, skills: draft.skills.map((x) => x.id === sk.id ? { ...x, category: e.target.value as SkillCategory } : x) })}
                        className={inputClass}
                      >
                        <option value="Management & Strategy">Management &amp; Strategy</option>
                        <option value="Marketing & Consulting">Marketing &amp; Consulting</option>
                        <option value="People & Organization">People &amp; Organization</option>
                        <option value="Leadership & Execution">Leadership &amp; Execution</option>
                        <option value="Research & Analysis">Research &amp; Analysis</option>
                        <option value="Communication & Leadership">Communication &amp; Leadership</option>
                        <option value="Execution & Tools">Execution &amp; Tools</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => updateDraft({ ...draft, skills: draft.skills.filter((x) => x.id !== sk.id) })}
                        className="p-2 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sk.focus}
                      onChange={(e) => updateDraft({ ...draft, skills: draft.skills.map((x) => x.id === sk.id ? { ...x, focus: e.target.value } : x) })}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base">Leadership &amp; Achievements Timeline</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: LeadershipItem = {
                      id: `lead_${Date.now()}`,
                      title: 'Leadership Role or Distinction',
                      context: 'Institution / Organization',
                      period: '2026',
                      category: 'Leadership',
                      description: '',
                    };
                    updateDraft({ ...draft, leadership: [...draft.leadership, next] });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#243760] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>
              {draft.leadership.map((l) => (
                <div key={l.id} className="p-4 rounded-xl border border-slate-200 dark:border-[#243760] bg-white dark:bg-[#101A2F] space-y-2.5">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={l.title}
                      placeholder="Title"
                      onChange={(e) => updateDraft({ ...draft, leadership: draft.leadership.map((x) => x.id === l.id ? { ...x, title: e.target.value } : x) })}
                      className={`${inputClass} md:col-span-4`}
                    />
                    <input
                      type="text"
                      value={l.context}
                      placeholder="Organization / Context"
                      onChange={(e) => updateDraft({ ...draft, leadership: draft.leadership.map((x) => x.id === l.id ? { ...x, context: e.target.value } : x) })}
                      className={`${inputClass} md:col-span-3`}
                    />
                    <input
                      type="text"
                      value={l.period || ''}
                      placeholder="Period (e.g. 2024–2026)"
                      onChange={(e) => updateDraft({ ...draft, leadership: draft.leadership.map((x) => x.id === l.id ? { ...x, period: e.target.value } : x) })}
                      className={`${inputClass} md:col-span-2`}
                    />
                    <select
                      value={l.category || 'Leadership'}
                      onChange={(e) => updateDraft({ ...draft, leadership: draft.leadership.map((x) => x.id === l.id ? { ...x, category: e.target.value as 'Leadership' | 'Achievement' } : x) })}
                      className={`${inputClass} md:col-span-2`}
                    >
                      <option value="Leadership">Leadership</option>
                      <option value="Achievement">Achievement</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => updateDraft({ ...draft, leadership: draft.leadership.filter((x) => x.id !== l.id) })}
                      className="p-2 text-rose-500 cursor-pointer flex items-center justify-center"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={l.description}
                    placeholder="Verified description"
                    onChange={(e) => updateDraft({ ...draft, leadership: draft.leadership.map((x) => x.id === l.id ? { ...x, description: e.target.value } : x) })}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base">Certificates &amp; Credentials Gallery ({(draft.certifications || []).length})</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Upload real PDF or image certificates to showcase in Section 06B without fabricating unverified IDs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: CertificationItem = {
                      id: `cert_${Date.now()}`,
                      title: 'Certificate Title',
                      issuer: 'Issuing Institution',
                      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
                      credentialType: 'Course Certificate',
                      fileUrl: '',
                      fileName: '',
                      fileMimeType: '',
                      verificationInfo: '',
                    };
                    updateDraft({ ...draft, certifications: [next, ...(draft.certifications || [])] });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#243760] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Credential
                </button>
              </div>
              {(draft.certifications || []).map((cert) => (
                <div key={cert.id} className="p-4 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={cert.title}
                      placeholder="Credential / Certificate Title"
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).map((x) =>
                            x.id === cert.id ? { ...x, title: e.target.value } : x
                          ),
                        })
                      }
                      className={`${inputClass} md:col-span-4`}
                    />
                    <input
                      type="text"
                      value={cert.issuer}
                      placeholder="Issuer (e.g. Harvard ManageMentor)"
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).map((x) =>
                            x.id === cert.id ? { ...x, issuer: e.target.value } : x
                          ),
                        })
                      }
                      className={`${inputClass} md:col-span-3`}
                    />
                    <input
                      type="text"
                      value={cert.date}
                      placeholder="Date (e.g. Nov 2026)"
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).map((x) =>
                            x.id === cert.id ? { ...x, date: e.target.value } : x
                          ),
                        })
                      }
                      className={`${inputClass} md:col-span-2`}
                    />
                    <input
                      type="text"
                      value={cert.credentialType}
                      placeholder="Type (e.g. Course Certificate)"
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).map((x) =>
                            x.id === cert.id ? { ...x, credentialType: e.target.value } : x
                          ),
                        })
                      }
                      className={`${inputClass} md:col-span-2`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).filter((x) => x.id !== cert.id),
                        })
                      }
                      className="p-2 text-rose-500 cursor-pointer flex items-center justify-center"
                      aria-label={`Remove ${cert.title || 'credential'}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="url"
                      value={cert.verificationInfo || ''}
                      placeholder="Official verification URL (optional)"
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          certifications: (draft.certifications || []).map((x) =>
                            x.id === cert.id ? { ...x, verificationInfo: e.target.value } : x
                          ),
                        })
                      }
                      className={`${inputClass} flex-1 min-w-[220px]`}
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingKey === cert.id ? 'Uploading...' : 'Upload PDF / Image'}</span>
                      <input
                        type="file"
                        accept="application/pdf,image/*"
                        onChange={(e) => handleCertificateUpload(cert.id, e)}
                        className="sr-only"
                      />
                    </label>
                    {cert.fileUrl && (
                      <a
                        href={sanitizeUrl(cert.fileUrl, '#')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                      >
                        View Uploaded File
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 9. MY PROJECTS CRUD */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base">My Projects</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage genuine academic, business, and technology builds. Include technologies, GitHub link, live demo link, and status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next: ProjectItem = {
                    id: `proj_${Date.now()}`,
                    title: 'New Project',
                    category: 'Business Case Studies',
                    period: '2026',
                    status: 'In Progress',
                    technologies: [],
                    description: '',
                    problemStatement: '',
                    proposedSolution: '',
                    myContribution: '',
                    keyLearning: '',
                    objectives: '',
                    challenges: '',
                    solutions: '',
                    outcomes: '',
                    imageUrl: '',
                    githubUrl: '',
                    demoUrl: '',
                    link: '',
                  };
                  updateDraft({ ...draft, projects: [next, ...(draft.projects || [])] });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>
            {(draft.projects || []).length === 0 && (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-[#1B2845] text-xs text-slate-500 dark:text-slate-400 text-center">
                No projects added yet. Only genuine builds will appear publicly on your portfolio.
              </div>
            )}
            {(draft.projects || []).map((proj) => (
              <div key={proj.id} className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm">{proj.title}</strong>
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer underline">
                      {uploadingKey === proj.id ? 'Uploading...' : 'Upload Project Image'}
                      <input type="file" accept="image/*" onChange={(e) => handleProjectImageUpload(proj.id, e)} className="sr-only" />
                    </label>
                    <button
                      type="button"
                      onClick={() => updateDraft({ ...draft, projects: (draft.projects || []).filter((x) => x.id !== proj.id) })}
                      className="text-xs text-rose-500 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, title: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Project Title"
                  />
                  <input
                    type="text"
                    value={proj.category}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, category: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Project Category"
                  />
                  <select
                    value={proj.status || 'Completed'}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, status: e.target.value as ProjectStatus } : x) })}
                    className={inputClass}
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Planning">Planning</option>
                    <option value="Research">Research</option>
                  </select>
                  <input
                    type="text"
                    value={proj.period}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, period: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Period (e.g. 2026)"
                  />
                </div>
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, description: e.target.value } : x) })}
                  className={inputClass}
                  placeholder="Project Description"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={(proj.technologies || []).join(', ')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        projects: draft.projects.map((x) =>
                          x.id === proj.id
                            ? {
                                ...x,
                                technologies: e.target.value
                                  .split(',')
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              }
                            : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="Technologies or frameworks used (comma separated, e.g. Market Research, Strategy, Financial Modelling)"
                  />
                  <input
                    type="url"
                    value={proj.imageUrl || ''}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, imageUrl: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Project Image URL (or use Upload Project Image above)"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="url"
                    value={proj.githubUrl || ''}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, githubUrl: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="GitHub Repository URL (optional)"
                  />
                  <input
                    type="url"
                    value={proj.demoUrl || proj.link || ''}
                    onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, demoUrl: e.target.value, link: e.target.value } : x) })}
                    className={inputClass}
                    placeholder="Live Demo / Project URL (optional)"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <textarea rows={2} value={proj.problemStatement ?? proj.objectives} onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, problemStatement: e.target.value, objectives: e.target.value } : x) })} className={inputClass} placeholder="Problem Statement" />
                  <textarea rows={2} value={proj.proposedSolution ?? proj.solutions} onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, proposedSolution: e.target.value, solutions: e.target.value } : x) })} className={inputClass} placeholder="Proposed Solution" />
                  <textarea rows={2} value={proj.myContribution ?? proj.challenges} onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, myContribution: e.target.value, challenges: e.target.value } : x) })} className={inputClass} placeholder="My Contribution" />
                  <textarea rows={2} value={proj.keyLearning ?? proj.outcomes} onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, keyLearning: e.target.value, outcomes: e.target.value } : x) })} className={inputClass} placeholder="Key Learning" />
                </div>
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={labelClass}>Project Gallery Images (one URL per line, optional)</label>
                    <label className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer underline">
                      {uploadingKey === `${proj.id}_gallery` ? 'Uploading...' : '+ Upload Gallery Image'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleProjectGalleryUpload(proj.id, e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={(proj.galleryImages || []).join('\n')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        projects: draft.projects.map((x) =>
                          x.id === proj.id
                            ? {
                                ...x,
                                galleryImages: e.target.value
                                  .split('\n')
                                  .map((u) => u.trim())
                                  .filter(Boolean),
                              }
                            : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="https://... (optional additional gallery image URLs)"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                  <input type="checkbox" checked={Boolean(proj.featured)} onChange={(e) => updateDraft({ ...draft, projects: draft.projects.map((x) => x.id === proj.id ? { ...x, featured: e.target.checked } : x) })} />
                  <span>Mark as Featured Project</span>
                </label>
              </div>
            ))}
          </div>
        )}

        {/* 11B. MY LEARNING JOURNEY TIMELINE */}
        {activeTab === 'journey' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base">My Learning Journey</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage academic progress, skills in progress, courses and learning activities, personal milestones, and future goals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next: JourneyItem = {
                    id: `jrn_${Date.now()}`,
                    period: '2026',
                    title: 'New Learning Milestone',
                    organization: 'IIM Udaipur / Self-Study',
                    category: 'Academic Progress',
                    location: '',
                    description: '',
                  };
                  updateDraft({ ...draft, journey: [next, ...(draft.journey || [])] });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Journey Milestone
              </button>
            </div>
            {(draft.journey || []).map((item, idx) => (
              <div key={item.id} className="p-5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <strong className="text-sm">{item.title}</strong>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const list = [...(draft.journey || [])];
                        if (idx > 0) {
                          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                          updateDraft({ ...draft, journey: list });
                        }
                      }}
                      className="p-1.5 rounded border border-slate-200 dark:border-[#1B2845] disabled:opacity-40 cursor-pointer"
                      aria-label="Move milestone up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === (draft.journey || []).length - 1}
                      onClick={() => {
                        const list = [...(draft.journey || [])];
                        if (idx < list.length - 1) {
                          [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                          updateDraft({ ...draft, journey: list });
                        }
                      }}
                      className="p-1.5 rounded border border-slate-200 dark:border-[#1B2845] disabled:opacity-40 cursor-pointer"
                      aria-label="Move milestone down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          journey: (draft.journey || []).filter((x) => x.id !== item.id),
                        })
                      }
                      className="p-1.5 text-rose-500 cursor-pointer"
                      aria-label="Delete milestone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id ? { ...x, title: e.target.value } : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="Milestone Title"
                  />
                  <input
                    type="text"
                    value={item.organization}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id ? { ...x, organization: e.target.value } : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="Institution / Focus"
                  />
                  <input
                    type="text"
                    value={item.period}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="Time Period"
                  />
                  <select
                    value={item.category}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id
                            ? { ...x, category: e.target.value as JourneyItem['category'] }
                            : x
                        ),
                      })
                    }
                    className={inputClass}
                  >
                    <option value="Academic Progress">Academic Progress</option>
                    <option value="Skills in Progress">Skills in Progress</option>
                    <option value="Courses & Learning">Courses &amp; Learning</option>
                    <option value="Personal Milestones">Personal Milestones</option>
                    <option value="Future Goals">Future Goals</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={item.location || ''}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id ? { ...x, location: e.target.value } : x
                        ),
                      })
                    }
                    className={inputClass}
                    placeholder="Location (optional)"
                  />
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        journey: (draft.journey || []).map((x) =>
                          x.id === item.id ? { ...x, description: e.target.value } : x
                        ),
                      })
                    }
                    className={`${inputClass} sm:col-span-2`}
                    placeholder="Concise description of learning and progress..."
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 11B. MY POSTS & QUICK COMPOSER */}
        {activeTab === 'posts' && (
          <div className="space-y-6">
            <div className="p-5 sm:p-6 rounded-xl border border-[#C9A96E]/50 dark:border-[#243760] bg-white dark:bg-[#0B1221] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base">Create a New Post</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Anything you post here appears directly in the dedicated &ldquo;My Posts &amp; Updates&rdquo; section on your portfolio.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newPostDraft.title}
                  onChange={(e) => setNewPostDraft((prev) => ({ ...prev, title: e.target.value }))}
                  className={inputClass}
                  placeholder="Headline (optional)"
                />
                <select
                  value={newPostDraft.category}
                  onChange={(e) =>
                    setNewPostDraft((prev) => ({
                      ...prev,
                      category: e.target.value as PostCategory,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="Update">Update</option>
                  <option value="Thought">Thought</option>
                  <option value="Campus Life">Campus Life</option>
                  <option value="Announcement">Announcement</option>
                  <option value="Business Insight">Business Insight</option>
                  <option value="LinkedIn Highlight">LinkedIn Highlight</option>
                  <option value="Milestone">Milestone</option>
                </select>
                <input
                  type="date"
                  value={newPostDraft.publishedAt}
                  onChange={(e) =>
                    setNewPostDraft((prev) => ({ ...prev, publishedAt: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <textarea
                rows={4}
                value={newPostDraft.content}
                onChange={(e) => setNewPostDraft((prev) => ({ ...prev, content: e.target.value }))}
                className={inputClass}
                placeholder="Write your post, reflection, campus highlight, or announcement..."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={newPostDraft.externalUrl}
                  onChange={(e) =>
                    setNewPostDraft((prev) => ({ ...prev, externalUrl: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="External post link (e.g. LinkedIn post URL, optional)"
                />
                <input
                  type="text"
                  value={newPostDraft.externalLabel}
                  onChange={(e) =>
                    setNewPostDraft((prev) => ({ ...prev, externalLabel: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="Link label (e.g. View on LinkedIn, optional)"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingKey === 'new_post_img'
                        ? 'Uploading...'
                        : newPostDraft.imageUrl
                          ? 'Change Image'
                          : 'Attach Photo (Optional)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNewPostImageUpload}
                      className="sr-only"
                    />
                  </label>
                  {newPostDraft.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setNewPostDraft((prev) => ({ ...prev, imageUrl: '', imageAlt: '' }))
                      }
                      className="text-xs text-rose-500 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPostDraft.pinned}
                      onChange={(e) =>
                        setNewPostDraft((prev) => ({ ...prev, pinned: e.target.checked }))
                      }
                    />
                    <span>Pin to top</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving || !newPostDraft.content.trim()}
                    onClick={() => {
                      const entry: PostItem = {
                        id: `post_${Date.now()}`,
                        title: newPostDraft.title.trim(),
                        content: newPostDraft.content.trim(),
                        category: newPostDraft.category,
                        publishedAt:
                          newPostDraft.publishedAt || new Date().toISOString().slice(0, 10),
                        imageUrl: newPostDraft.imageUrl.trim(),
                        imageAlt: newPostDraft.imageAlt.trim(),
                        externalUrl: newPostDraft.externalUrl.trim(),
                        externalLabel: newPostDraft.externalLabel.trim(),
                        pinned: newPostDraft.pinned,
                        published: false,
                      };
                      updateDraft((prev) => ({ ...prev, posts: [entry, ...(prev.posts || [])] }));
                      setNewPostDraft({
                        title: '',
                        category: 'Update',
                        publishedAt: new Date().toISOString().slice(0, 10),
                        content: '',
                        imageUrl: '',
                        imageAlt: '',
                        externalUrl: '',
                        externalLabel: '',
                        pinned: false,
                      });
                      setNotice({ type: 'success', text: 'Post saved to your private draft list.' });
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] disabled:opacity-50 cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving || !newPostDraft.content.trim()}
                    onClick={async () => {
                      const entry: PostItem = {
                        id: `post_${Date.now()}`,
                        title: newPostDraft.title.trim(),
                        content: newPostDraft.content.trim(),
                        category: newPostDraft.category,
                        publishedAt:
                          newPostDraft.publishedAt || new Date().toISOString().slice(0, 10),
                        imageUrl: newPostDraft.imageUrl.trim(),
                        imageAlt: newPostDraft.imageAlt.trim(),
                        externalUrl: newPostDraft.externalUrl.trim(),
                        externalLabel: newPostDraft.externalLabel.trim(),
                        pinned: newPostDraft.pinned,
                        published: true,
                      };
                      const nextDraft: PortfolioData = {
                        ...draft,
                        posts: [entry, ...(draft.posts || [])],
                      };
                      setDraft(nextDraft);
                      await handleSavePublish(
                        entry.title ? `Published Post: ${entry.title}` : 'Published New Post',
                        nextDraft
                      );
                      setNewPostDraft({
                        title: '',
                        category: 'Update',
                        publishedAt: new Date().toISOString().slice(0, 10),
                        content: '',
                        imageUrl: '',
                        imageAlt: '',
                        externalUrl: '',
                        externalLabel: '',
                        pinned: false,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{saving ? 'Publishing...' : 'Publish Post Live'}</span>
                  </button>
                </div>
              </div>

              {newPostDraft.imageUrl && (
                <div className="pt-2">
                  <img
                    src={sanitizeUrl(newPostDraft.imageUrl, '')}
                    alt={newPostDraft.imageAlt || 'New post attachment preview'}
                    className="max-h-44 rounded-lg border border-slate-200 dark:border-[#232A38] object-cover"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your Posts ({(draft.posts || []).length})
              </h3>
              {(draft.posts || []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No posts created yet. Use the composer above to publish your first post.
                </p>
              ) : (
                (draft.posts || []).map((post) => (
                  <div
                    key={post.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={post.published}
                            onChange={(e) =>
                              updateDraft({
                                ...draft,
                                posts: (draft.posts || []).map((x) =>
                                  x.id === post.id ? { ...x, published: e.target.checked } : x
                                ),
                              })
                            }
                          />
                          <span>{post.published ? 'Published Live' : 'Draft / Hidden'}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(post.pinned)}
                            onChange={(e) =>
                              updateDraft({
                                ...draft,
                                posts: (draft.posts || []).map((x) =>
                                  x.id === post.id ? { ...x, pinned: e.target.checked } : x
                                ),
                              })
                            }
                          />
                          <span>Pinned</span>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).filter((x) => x.id !== post.id),
                          })
                        }
                        className="text-xs text-rose-500 cursor-pointer"
                      >
                        Delete Post
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={post.title || ''}
                        onChange={(e) =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).map((x) =>
                              x.id === post.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                        className={inputClass}
                        placeholder="Headline (optional)"
                      />
                      <select
                        value={post.category}
                        onChange={(e) =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).map((x) =>
                              x.id === post.id
                                ? { ...x, category: e.target.value as PostCategory }
                                : x
                            ),
                          })
                        }
                        className={inputClass}
                      >
                        <option value="Update">Update</option>
                        <option value="Thought">Thought</option>
                        <option value="Campus Life">Campus Life</option>
                        <option value="Announcement">Announcement</option>
                        <option value="Business Insight">Business Insight</option>
                        <option value="LinkedIn Highlight">LinkedIn Highlight</option>
                        <option value="Milestone">Milestone</option>
                      </select>
                      <input
                        type="date"
                        value={post.publishedAt}
                        onChange={(e) =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).map((x) =>
                              x.id === post.id ? { ...x, publishedAt: e.target.value } : x
                            ),
                          })
                        }
                        className={inputClass}
                      />
                    </div>

                    <textarea
                      rows={3}
                      value={post.content}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          posts: (draft.posts || []).map((x) =>
                            x.id === post.id ? { ...x, content: e.target.value } : x
                          ),
                        })
                      }
                      className={inputClass}
                      placeholder="Post content"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="url"
                        value={post.externalUrl || ''}
                        onChange={(e) =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).map((x) =>
                              x.id === post.id ? { ...x, externalUrl: e.target.value } : x
                            ),
                          })
                        }
                        className={inputClass}
                        placeholder="External URL (optional)"
                      />
                      <input
                        type="text"
                        value={post.externalLabel || ''}
                        onChange={(e) =>
                          updateDraft({
                            ...draft,
                            posts: (draft.posts || []).map((x) =>
                              x.id === post.id ? { ...x, externalLabel: e.target.value } : x
                            ),
                          })
                        }
                        className={inputClass}
                        placeholder="Link Label (optional)"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingKey === `post_img_${post.id}`
                            ? 'Uploading...'
                            : post.imageUrl
                              ? 'Replace Photo'
                              : 'Upload Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleExistingPostImageUpload(post.id, e)}
                          className="sr-only"
                        />
                      </label>
                      {post.imageUrl && (
                        <>
                          <a
                            href={sanitizeUrl(post.imageUrl, '#')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                          >
                            View Photo
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({
                                ...draft,
                                posts: (draft.posts || []).map((x) =>
                                  x.id === post.id ? { ...x, imageUrl: '', imageAlt: '' } : x
                                ),
                              })
                            }
                            className="text-xs text-rose-500 hover:underline cursor-pointer"
                          >
                            Remove Photo
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 12. BLOG & INSIGHTS CRUD */}
        {activeTab === 'blog' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base">Blog &amp; Insights Articles</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only you (the verified website owner) can publish, feature, edit, or delete articles.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next: BlogPostItem = {
                    id: `blog_${Date.now()}`,
                    title: 'New Management Insight',
                    category: 'Entrepreneurship',
                    excerpt: 'Short summary for card preview.',
                    content: 'Write your full article here...',
                    publishedAt: new Date().toISOString().slice(0, 10),
                    readTime: '3 min read',
                    published: true,
                    featured: false,
                  };
                  updateDraft({ ...draft, blogPosts: [next, ...(draft.blogPosts || [])] });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Article
              </button>
            </div>
            {(draft.blogPosts || []).map((post) => (
              <div key={post.id} className="p-5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={post.published}
                        onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, published: e.target.checked } : x) })}
                      />
                      <span>{post.published ? 'Published' : 'Draft'}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(post.featured)}
                        onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, featured: e.target.checked } : x) })}
                      />
                      <span>Featured Article</span>
                    </label>
                  </div>
                  <button type="button" onClick={() => updateDraft({ ...draft, blogPosts: draft.blogPosts.filter((x) => x.id !== post.id) })} className="text-xs text-rose-500 cursor-pointer">
                    Delete Article
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input type="text" value={post.title} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, title: e.target.value } : x) })} className={inputClass} placeholder="Article Title" />
                  <select value={post.category} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, category: e.target.value as BlogCategory } : x) })} className={inputClass}>
                    <option value="Entrepreneurship">Entrepreneurship</option>
                    <option value="Business & Management">Business &amp; Management</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Technology & Innovation">Technology &amp; Innovation</option>
                    <option value="Student Life">Student Life</option>
                    <option value="Personal Learning">Personal Learning</option>
                  </select>
                  <input type="date" value={post.publishedAt} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, publishedAt: e.target.value } : x) })} className={inputClass} />
                  <input type="text" value={post.readTime} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, readTime: e.target.value } : x) })} className={inputClass} placeholder="Read time (e.g. 3 min read)" />
                </div>
                <input type="text" value={post.excerpt} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, excerpt: e.target.value } : x) })} className={inputClass} placeholder="Excerpt" />
                <textarea rows={4} value={post.content} onChange={(e) => updateDraft({ ...draft, blogPosts: draft.blogPosts.map((x) => x.id === post.id ? { ...x, content: e.target.value } : x) })} className={inputClass} placeholder="Article Content" />
              </div>
            ))}
          </div>
        )}

        {/* 13. CV, CONTACT & EMAIL NOTIFICATIONS */}
        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-[#243760] bg-white dark:bg-[#101A2F] space-y-4">
              <h2 className="font-display text-base">Official FlipLink CV</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Only your official FlipLink CV is shown to public visitors on your portfolio. Manage the FlipLink URL below.
              </p>
              <div>
                <label className={labelClass}>Official FlipLink CV URL</label>
                <input
                  type="url"
                  value={draft.contact.cvFlipLinkUrl}
                  onChange={(e) => updateDraft({ ...draft, contact: { ...draft.contact, cvFlipLinkUrl: e.target.value } })}
                  className={inputClass}
                />
              </div>
              {draft.contact.cvFlipLinkUrl && (
                <a
                  href={sanitizeUrl(draft.contact.cvFlipLinkUrl, '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#244B8F] text-white hover:bg-[#1D3E7A] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C8A96A]" />
                  <span>Open Official FlipLink CV</span>
                </a>
              )}
              <div className="pt-3 border-t border-slate-200 dark:border-[#243760] space-y-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Private Server PDF Backup (Optional Owner Archive Only)
                </p>
                <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-[#243760] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingKey === 'resume' ? 'Uploading PDF...' : 'Upload Private PDF Backup'}</span>
                  <input type="file" accept="application/pdf" onChange={handleResumeUpload} className="sr-only" />
                </label>
                <a
                  href="/api/resume/download?preview=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244B8F] dark:text-[#C8A96A] hover:underline"
                >
                  <FileText className="w-3.5 h-3.5" /> Preview Private Archive PDF
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
              <h2 className="font-display text-base">Contact &amp; Email Notification Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Phone</label>
                  <input type="text" value={draft.contact.phone} onChange={(e) => updateDraft({ ...draft, contact: { ...draft.contact, phone: e.target.value } })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>WhatsApp Number</label>
                  <input type="text" value={draft.contact.whatsappNumber} onChange={(e) => updateDraft({ ...draft, contact: { ...draft.contact, whatsappNumber: e.target.value } })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Public Contact Email</label>
                  <input
                    type="email"
                    value={draft.contact.email}
                    onChange={(e) => {
                      const nextEmail = e.target.value;
                      updateDraft((prev) => {
                        const prevEmail = prev.contact.email || '';
                        const syncNotif =
                          !prev.contact.notificationEmail || prev.contact.notificationEmail === prevEmail;
                        return {
                          ...prev,
                          contact: {
                            ...prev.contact,
                            email: nextEmail,
                            notificationEmail: syncNotif ? nextEmail : prev.contact.notificationEmail,
                          },
                        };
                      });
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Notification Recipient Email</label>
                  <input
                    type="email"
                    value={draft.contact.notificationEmail || draft.contact.email}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, notificationEmail: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>LinkedIn URL</label>
                  <input
                    type="url"
                    value={draft.contact.linkedinUrl}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, linkedinUrl: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>GitHub URL (Optional)</label>
                  <input
                    type="url"
                    value={draft.contact.githubUrl || ''}
                    placeholder="https://github.com/username"
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, githubUrl: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Instagram URL (Optional)</label>
                  <input
                    type="url"
                    value={draft.contact.instagramUrl || ''}
                    placeholder="https://instagram.com/username"
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, instagramUrl: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Availability Hours</label>
                  <input
                    type="text"
                    value={draft.contact.availabilityHours}
                    onChange={(e) => {
                      const nextHours = e.target.value;
                      updateDraft((prev) => {
                        const oldHours = prev.contact.availabilityHours || '';
                        return {
                          ...prev,
                          contact: { ...prev.contact, availabilityHours: nextHours },
                          heroContent: prev.heroContent
                            ? {
                                ...prev.heroContent,
                                summaryCards: (prev.heroContent.summaryCards || []).map((card) =>
                                  card.id === 'sum-availability' &&
                                  (!oldHours || card.subtitle === oldHours)
                                    ? { ...card, subtitle: nextHours }
                                    : card
                                ),
                              }
                            : prev.heroContent,
                        };
                      });
                    }}
                    className={inputClass}
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={draft.contact.emailNotificationsEnabled !== false}
                  onChange={(e) => updateDraft({ ...draft, contact: { ...draft.contact, emailNotificationsEnabled: e.target.checked } })}
                />
                <span>Send instant email alerts on Hire Me enquiries, Contact messages &amp; Meeting requests</span>
              </label>
            </div>
          </div>
        )}

        {/* 13B. VERSION HISTORY, BACKUP & RESTORE */}
        {activeTab === 'versions' && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <div>
                    <h2 className="font-display text-lg">Version History, Backup &amp; Rollback</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Every publish automatically creates a version checkpoint. Load any previous version into Draft to preview, Restore it, or download a full JSON backup.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleClearHistory()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:border-red-400 cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear History (Keep Latest)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadBackup()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#1B2845] bg-slate-50 dark:bg-[#050811] text-slate-800 dark:text-slate-100 hover:border-[#3B82F6] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>Download Content Backup (.json)</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <input
                  type="text"
                  value={versionLabelInput}
                  onChange={(e) => setVersionLabelInput(e.target.value)}
                  placeholder="Optional checkpoint label (e.g. Before new design update)"
                  className={`${inputClass} max-w-md`}
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePublish()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Snapshot &amp; Publish Live</span>
                </button>
              </div>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221]">
              {versions.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No archived versions yet. Publishing updates creates restore checkpoints automatically.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-[#1B2845]">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          <span className="font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mr-2">
                            v{ver.versionNumber}
                          </span>
                          {ver.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(ver.createdAt).toLocaleString()} · {ver.summary}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRestoreVersion(ver.id, 'draft')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] hover:border-[#3B82F6] cursor-pointer"
                        >
                          Load as Draft
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRestoreVersion(ver.id, 'publish')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                        >
                          Restore &amp; Publish Live
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 14. SECURITY, BACKUP & 5-MINUTE BACKGROUND SYNC */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221]">
                <h2 className="font-display text-base mb-1.5">Verified Owner Account</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                  Protected with PBKDF2-HMAC password hashing, server-side session cookies, CSRF validation, and automatic 12-hour session expiry. Public registration is permanently disabled.
                </p>
                <p className="font-mono-tabular text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  {ownerEmail || DEFAULT_PORTFOLIO.contact.email}
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3">
                <h2 className="font-display text-base">Website Backup &amp; 5-Minute Sync</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Server background sync runs every 300 seconds and live clients refresh silently without overwriting unsaved edits. Download an encrypted-free JSON snapshot of all portfolio content, blog articles, projects, enquiries, and analytics anytime.
                </p>
                <p className="text-xs font-mono-tabular text-slate-500">
                  Last Synced: {syncInfo?.lastSyncedAt ? new Date(syncInfo.lastSyncedAt).toLocaleString() : 'Active'} · Cycles: {syncInfo?.syncCount ?? 0}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleDownloadBackup()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Content Backup (.json)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch('/api/admin/sync-now', {
                          method: 'POST',
                          credentials: 'include',
                          headers: getAuthHeaders(),
                        });
                        if (res.status === 401) {
                          setAuthenticated(false);
                          return;
                        }
                        const ct = res.headers.get('content-type') || '';
                        if (res.ok && ct.includes('application/json')) {
                          const d = (await res.json()) as { lastSyncedAt?: string; syncCount?: number };
                          setSyncInfo((prev) => ({
                            intervalSeconds: 300,
                            lastSyncedAt: d.lastSyncedAt || new Date().toISOString(),
                            syncCount: d.syncCount || (prev?.syncCount || 0) + 1,
                          }));
                          notifyPortfolioUpdated();
                          setNotice({ type: 'success', text: 'Manual synchronization completed across tabs.' });
                        } else {
                          setNotice({ type: 'error', text: 'Could not run manual synchronization.' });
                        }
                      } catch {
                        setNotice({ type: 'error', text: 'Network error running synchronization.' });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#1B2845] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Run Sync Now
                  </button>
                </div>
              </div>
            </div>

            <form
              onSubmit={handlePasswordChange}
              className="p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-4"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <h2 className="font-display text-base">Change Owner Passcode</h2>
              </div>
              <div>
                <label className={labelClass}>Current Passcode</label>
                <input type="password" required value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>New Passcode (min 6 characters)</label>
                <input type="password" required minLength={6} value={newPw} onChange={(e) => setNewPw(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Confirm New Passcode</label>
                <input type="password" required minLength={6} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className={inputClass} />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] cursor-pointer"
              >
                Update Passcode
              </button>
            </form>

            {/* SPAM PROTECTION (reCAPTCHA & ANTI-BOT SHIELD) */}
            <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                  <h2 className="font-display text-base">Spam Protection (reCAPTCHA &amp; Anti-Bot Shield)</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                      spamStats?.googleRecaptchaConfigured
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {spamStats?.googleRecaptchaConfigured
                      ? spamStats.mode === 'google_v3'
                        ? 'Google reCAPTCHA v3 Active'
                        : 'Google reCAPTCHA v2 Active'
                      : 'Built-In Human Verification + Honeypot + Rate Limit Active'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void refreshSpamStats()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-[#1B2845] cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Protected Public Forms</p>
                  <p className="font-display text-lg text-[#0B1221] dark:text-white mt-1">5 Endpoints</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Contact, Job Enquiries, Meetings, Testimonials, Newsletter
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Spam Submissions Blocked</p>
                  <p className="font-display text-lg text-[#1D4ED8] dark:text-[#60A5FA] mt-1">
                    {spamStats?.totalBlocked ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Honeypot traps, replay checks, link-spam &amp; rate-limit blocks
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#050811]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Google reCAPTCHA Keys</p>
                  <p className="font-display text-sm font-semibold text-[#0B1221] dark:text-white mt-1">
                    {spamStats?.googleRecaptchaConfigured
                      ? 'Configured (Site + Secret Verified)'
                      : 'Optional Upgrade Not Set'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Add <code className="px-1 rounded bg-slate-200 dark:bg-slate-800">RECAPTCHA_SITE_KEY</code> &amp;{' '}
                    <code className="px-1 rounded bg-slate-200 dark:bg-slate-800">RECAPTCHA_SECRET_KEY</code> in Secrets to enable Google reCAPTCHA widget.
                  </p>
                </div>
              </div>

              {spamStats && spamStats.recentEvents.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Recent Blocked Attempts
                  </p>
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-[#1B2845] rounded-xl border border-slate-200 dark:border-[#1B2845] px-3">
                    {spamStats.recentEvents.slice(0, 8).map((ev) => (
                      <div key={ev.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                          {ev.endpoint} · <span className="text-rose-600 dark:text-rose-400">{ev.reason}</span>
                        </span>
                        <span className="text-slate-400">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showLivePreview && (
        <AdminLivePreviewModal
          draft={draft}
          saving={saving}
          onClose={() => setShowLivePreview(false)}
          onSaveDraft={() => void handleSaveDraft()}
          onPublish={() => void handleSavePublish()}
        />
      )}
    </div>
  );
}
