export interface ProfileInfo {
  fullName: string;
  headline: string;
  institution: string;
  tagline: string;
  introduction: string;
  careerObjectives: string;
  highlights: string[];
  availabilityStatus: string;
  photoUrl: string;
  photoCaption: string;
  showGreetingClock: boolean;
}

export interface AboutPillar {
  id: string;
  title: string;
  description: string;
}

export interface AboutInfo {
  heading: string;
  leadQuote: string;
  vision?: string;
  mission?: string;
  philosophy?: string;
  values?: string[];
  paragraphs: string[];
  careerInterests: string;
  strengths: string[];
  expertiseAreas: string[];
  pillars: AboutPillar[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  period: string;
  location: string;
  details: string;
}

export type JourneyCategory =
  | 'Academic Progress'
  | 'Skills in Progress'
  | 'Courses & Learning'
  | 'Personal Milestones'
  | 'Future Goals'
  | 'Education'
  | 'Credentials & Skills'
  | 'Experience';

export interface JourneyItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  category: JourneyCategory;
  location?: string;
  description: string;
}

export interface CompetitionItem {
  id: string;
  title: string;
  organizer: string;
  date: string;
  category: string;
  participationNote: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialType: string;
  verificationInfo?: string;
  fileUrl: string;
  fileName: string;
  fileMimeType: string;
}

export type SkillCategory =
  | 'People & Organization'
  | 'Marketing & Consulting'
  | 'Management & Strategy'
  | 'Leadership & Execution'
  | 'Research & Analysis'
  | 'Communication & Leadership'
  | 'Execution & Tools';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  focus: string;
}

export interface LeadershipItem {
  id: string;
  title: string;
  context: string;
  period?: string;
  category?: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  duration: string;
  price?: string;
  deliverables?: string[];
  ctaLabel: string;
  published: boolean;
}

export interface InternshipUpdateInfo {
  comingSoon: boolean;
  badgeLabel: string;
  heading: string;
  description: string;
  organization: string;
  role: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
}

export type ProjectStatus = 'Planning' | 'In Progress' | 'Completed' | 'Research';

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  period: string;
  status?: ProjectStatus;
  technologies?: string[];
  description: string;
  problemStatement?: string;
  proposedSolution?: string;
  myContribution?: string;
  keyLearning?: string;
  objectives: string;
  challenges: string;
  solutions: string;
  outcomes: string;
  imageUrl?: string;
  galleryImages?: string[];
  githubUrl?: string;
  demoUrl?: string;
  link?: string;
  featured?: boolean;
}

export type BlogCategory =
  | 'Entrepreneurship'
  | 'Business & Management'
  | 'Marketing'
  | 'Technology & Innovation'
  | 'Student Life'
  | 'Personal Learning';

export interface BlogPostItem {
  id: string;
  title: string;
  category: BlogCategory;
  excerpt: string;
  content: string;
  publishedAt: string;
  readTime: string;
  published: boolean;
  featured?: boolean;
}

export type PostCategory =
  | 'Update'
  | 'Thought'
  | 'Campus Life'
  | 'Announcement'
  | 'Business Insight'
  | 'LinkedIn Highlight'
  | 'Milestone';

export interface PostItem {
  id: string;
  title?: string;
  content: string;
  category: PostCategory;
  publishedAt: string;
  imageUrl?: string;
  imageAlt?: string;
  externalUrl?: string;
  externalLabel?: string;
  pinned?: boolean;
  published: boolean;
}

export type TestimonialStatus = 'pending' | 'approved' | 'rejected' | 'flagged' | 'appealed';

export interface TestimonialModerationInfo {
  severity: 'none' | 'low' | 'medium' | 'high';
  categories: string[];
  reason: string;
  autoFlagged?: boolean;
  clientHash?: string;
  appealText?: string;
  appealedAt?: string;
  reviewedAt?: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  authorRole: string;
  organization: string;
  quote: string;
  status: TestimonialStatus;
  moderation?: TestimonialModerationInfo;
  createdAt: string;
}

export interface ModerationLogEntry {
  id: string;
  testimonialId?: string;
  clientHash: string;
  maskedActor: string;
  authorName: string;
  excerpt: string;
  decision: 'allowed_pending' | 'flagged_blocked' | 'appealed' | 'approved' | 'rejected' | 'deleted' | 'auto_blocked' | 'admin_blocked';
  severity: 'none' | 'low' | 'medium' | 'high';
  categories: string[];
  reason: string;
  source: 'ai_and_rules' | 'rules' | 'admin' | 'visitor_appeal';
  createdAt: string;
}

export interface BlockedOffender {
  id: string;
  clientHash: string;
  maskedActor: string;
  reason: string;
  strikes: number;
  blockedBy: 'auto' | 'admin';
  permanent: boolean;
  blockedAt: string;
  expiresAt?: string;
}

export interface CommentReportItem {
  id: string;
  testimonialId: string;
  commentAuthor: string;
  commentExcerpt: string;
  reason: string;
  details: string;
  reporterHash: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: string;
  reviewedAt?: string;
}

export interface ContactInfo {
  name: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  linkedinUrl: string;
  linkedinHandle: string;
  githubUrl?: string;
  instagramUrl?: string;
  location: string;
  availabilityHours: string;
  cvFlipLinkUrl: string;
  resumeFileUrl: string;
  resumeDownloadName: string;
  resumeOriginalName: string;
  resumeUpdatedAt: string;
  emailNotificationsEnabled?: boolean;
  notificationEmail?: string;
}

/* ---------- Full CMS / Website Customization Types ---------- */

export interface NavMenuItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  openInNewTab?: boolean;
}

export interface NavigationConfig {
  brandLabel: string;
  items: NavMenuItem[];
  ctaLabel: string;
  ctaHref: string;
  ctaVisible: boolean;
}

export type BuiltInSectionId =
  | 'about'
  | 'interests'
  | 'projects'
  | 'leadership'
  | 'achievements'
  | 'skills'
  | 'education'
  | 'resume'
  | 'services'
  | 'internship'
  | 'certifications'
  | 'competitions'
  | 'journey'
  | 'posts'
  | 'blog'
  | 'media-kit'
  | 'testimonials'
  | 'contact';

export interface BuiltInSectionSetting {
  id: BuiltInSectionId;
  name: string;
  kicker: string;
  title: string;
  subtitle: string;
  visible: boolean;
  order: number;
  backgroundTone?: 'default' | 'alt';
}

export interface HeroCustomText {
  availabilityHeading: string;
  ctaViewCv: string;
  ctaExploreWork: string;
  ctaBookMeeting: string;
  ctaConnect: string;
  summaryCards: {
    id: string;
    kicker: string;
    title: string;
    subtitle: string;
  }[];
  dossierTitle: string;
  highlightsHeading: string;
}

export interface FooterCustomText {
  copyrightText: string;
  adminSignInLabel: string;
  showVisitorCount: boolean;
}

export type CustomBlockType =
  | 'text'
  | 'card'
  | 'image'
  | 'button'
  | 'stat'
  | 'list'
  | 'cta_banner'
  | 'spacer';

export interface CustomBlock {
  id: string;
  type: CustomBlockType;
  colSpan?: 1 | 2 | 3 | 4;
  kicker?: string;
  heading?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  buttonLabel?: string;
  buttonHref?: string;
  buttonVariant?: 'primary' | 'secondary' | 'outline';
  openInNewTab?: boolean;
  statValue?: string;
  statLabel?: string;
  listItems?: string[];
  align?: 'left' | 'center';
}

export interface CustomSection {
  id: string;
  anchorId: string;
  name: string;
  kicker: string;
  title: string;
  subtitle: string;
  visible: boolean;
  order: number;
  columns: 1 | 2 | 3 | 4;
  backgroundTone: 'default' | 'alt' | 'accent' | 'custom';
  customBgLight?: string;
  customBgDark?: string;
  paddingSize: 'compact' | 'normal' | 'spacious';
  blocks: CustomBlock[];
}

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  kicker?: string;
  metaDescription?: string;
  published: boolean;
  sections: CustomSection[];
}

export type DisplayFontOption =
  | 'Marcellus'
  | 'Playfair Display'
  | 'Fraunces'
  | 'Cormorant Garamond'
  | 'Plus Jakarta Sans'
  | 'Outfit'
  | 'Bricolage Grotesque';

export type BodyFontOption =
  | 'Manrope'
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Public Sans'
  | 'Lora'
  | 'Source Serif 4';

export interface DesignSettings {
  defaultTheme: 'dark' | 'light';
  displayFont: DisplayFontOption;
  bodyFont: BodyFontOption;
  accentLight: string;
  accentDark: string;
  bgLightPrimary: string;
  bgLightSecondary: string;
  bgDarkPrimary: string;
  bgDarkSecondary: string;
  containerWidth: 'narrow' | 'standard' | 'wide';
  sectionSpacing: 'compact' | 'standard' | 'spacious';
  cardRadius: 'sharp' | 'rounded' | 'soft';
  heroLayout: 'split' | 'centered';
}

export interface PortfolioVersionEntry {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  summary: string;
  snapshot: PortfolioData;
}

export interface PortfolioData {
  profile: ProfileInfo;
  about: AboutInfo;
  showServicesSection?: boolean;
  servicesComingSoon: boolean;
  services: ServiceItem[];
  internshipUpdate?: InternshipUpdateInfo;
  education: EducationItem[];
  projects: ProjectItem[];
  competitions: CompetitionItem[];
  certifications: CertificationItem[];
  skills: SkillItem[];
  leadership: LeadershipItem[];
  journey?: JourneyItem[];
  posts?: PostItem[];
  blogPosts: BlogPostItem[];
  testimonials?: TestimonialItem[];
  contact: ContactInfo;
  /* Full CMS customization fields */
  design?: DesignSettings;
  navigation?: NavigationConfig;
  heroContent?: HeroCustomText;
  footerContent?: FooterCustomText;
  builtInSections?: BuiltInSectionSetting[];
  customSections?: CustomSection[];
  customPages?: CustomPage[];
  updatedAt: string;
  lastPublishedAt?: string;
  lastSyncedAt?: string;
  syncVersion?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface HireEnquiry {
  id: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  enquiryType: string;
  serviceRequired: string;
  projectDescription: string;
  budget: string;
  expectedDeadline: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt: string;
}

export interface MeetingRequest {
  id: string;
  name: string;
  email: string;
  preferredDate: string;
  preferredTime: string;
  meetingPurpose: string;
  status: 'pending' | 'confirmed' | 'completed';
  createdAt: string;
}

export type NewsletterSubscriberSource = 'homepage' | 'modal' | 'contact_card' | 'admin';

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  status: 'subscribed' | 'unsubscribed';
  consent: boolean;
  consentAt?: string;
  unsubscribedAt?: string;
  source?: NewsletterSubscriberSource;
  welcomeSent?: boolean;
  welcomeSentAt?: string;
  welcomeProvider?: string;
  createdAt: string;
}

export type NewsletterCategory =
  | 'custom'
  | 'project'
  | 'certificate'
  | 'achievement'
  | 'portfolio_update';

export interface NewsletterCampaignItem {
  id: string;
  subject: string;
  body: string;
  category: NewsletterCategory;
  recipientMode: 'all' | 'selected';
  targetCount: number;
  sentCount: number;
  failedCount: number;
  recipients: string[];
  senderEmail: string;
  provider: 'brevo' | 'gmail_api' | 'gmail_smtp' | 'resend' | 'logged';
  status: 'sent' | 'partial' | 'failed';
  errorReason?: string;
  createdAt: string;
}

export interface AnalyticsDailyBucket {
  date: string;
  visitors: number;
  pageViews: number;
}

export interface WeeklyVisitorBucket {
  weekKey: string;
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  visitors: number;
  totalVisits: number;
  endedAt?: string;
}

export interface AnalyticsSummary {
  totalVisitors: number;
  dailyVisitors: number;
  monthlyVisitors: number;
  weeklyVisitors: number;
  weeklyVisits: number;
  currentWeek: WeeklyVisitorBucket;
  weeklyHistory: WeeklyVisitorBucket[];
  totalPageViews: number;
  sectionViews: Record<string, number>;
  serviceInterest: Record<string, number>;
  cvActions: {
    preview: number;
    download: number;
    open: number;
  };
  hireEnquiriesCount: number;
  contactSubmissionsCount: number;
  meetingRequestsCount: number;
  dailyTrend: AnalyticsDailyBucket[];
  webVitals?: {
    samples: number;
    lcpMs?: number;
    fcpMs?: number;
    cls?: number;
    ttfbMs?: number;
  };
  lastUpdatedAt: string;
}

export type EmailActionMode = 'compose' | 'reply' | 'forward' | 'notification';

export interface EmailHistoryItem {
  id: string;
  mode: EmailActionMode;
  direction: 'outbound' | 'inbound_alert';
  sourceType?:
    | 'contact'
    | 'job_enquiry'
    | 'meeting'
    | 'manual'
    | 'newsletter_welcome'
    | 'newsletter_campaign';
  relatedId?: string;
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  body: string;
  threadId?: string;
  gmailMessageId?: string;
  provider: 'brevo' | 'gmail_api' | 'gmail_smtp' | 'resend' | 'formsubmit' | 'logged';
  status: 'sent' | 'failed';
  errorReason?: string;
  createdAt: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  date: string;
  messageIdHeader?: string;
  unread: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

export interface EmailSystemStatus {
  ownerEmail: string;
  notificationEmail: string;
  emailNotificationsEnabled: boolean;
  brevoConfigured: boolean;
  brevoSenderEmail: string;
  smtpConfigured: boolean;
  smtpUserMasked: string;
  resendConfigured: boolean;
  oauthClientConfigured: boolean;
  historyCount: number;
}

export type SpamProtectionMode = 'google_v2' | 'google_v3' | 'builtin';

export interface SpamProtectionPublicConfig {
  enabled: boolean;
  mode: SpamProtectionMode;
  siteKey: string | null;
  googleRecaptchaConfigured: boolean;
}

export interface SpamBlockedEvent {
  id: string;
  endpoint: string;
  reason: string;
  createdAt: string;
}

export interface SpamProtectionStats {
  mode: SpamProtectionMode;
  googleRecaptchaConfigured: boolean;
  siteKeyConfigured: boolean;
  secretKeyConfigured: boolean;
  totalBlocked: number;
  byReason: Record<string, number>;
  recentEvents: SpamBlockedEvent[];
}
