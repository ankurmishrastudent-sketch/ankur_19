export type PolicySlug =
  | 'privacy-policy'
  | 'terms-and-conditions'
  | 'cookie-policy'
  | 'disclaimer'
  | 'copyright-intellectual-property'
  | 'ai-assistant-disclaimer'
  | 'contact-communication-policy'
  | 'data-retention-deletion-policy'
  | 'accessibility-statement'
  | 'external-links-disclaimer';

export interface PolicySectionBlock {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface PolicyDocument {
  slug: PolicySlug;
  title: string;
  shortTitle: string;
  summary: string;
  effectiveDate: string;
  lastUpdated: string;
  blocks: PolicySectionBlock[];
}

export const POLICY_EFFECTIVE_DATE = 'December 15, 2026';
export const POLICY_LAST_UPDATED = 'December 15, 2026';

export function getLegalPolicies(ownerName: string, ownerEmail: string): PolicyDocument[] {
  const safeName = ownerName || 'Ankur Mishra';
  const safeEmail = ownerEmail || 'ankurmishrastudent@gmail.com';

  return [
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      shortTitle: 'Privacy Policy',
      summary:
        'Describes the information processed when you use this portfolio, why it is used, and how to contact the owner with a privacy request.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Scope & Data Fiduciary Context',
          paragraphs: [
            `This Privacy Policy describes how personal data is collected, stored, and used on the personal portfolio website owned and operated individually by ${safeName} (“I”, “me”, or “the Portfolio Owner”).`,
            'This is an independent personal portfolio, not a corporate service. This notice describes current site behavior and is not legal advice or a statement that the site has been audited for compliance with any particular law.',
          ],
        },
        {
          heading: '2. Personal Data Collected & Purpose',
          paragraphs: [
            'The site processes information you submit, browser preferences needed for site features, and optional analytics only after you grant consent:',
          ],
          bullets: [
            'Contact, Meeting & Opportunity Forms: Name, email address, optional phone/WhatsApp number, organisation/role details (if entered), preferred meeting date/time, subject, and message—collected solely to read and reply to your enquiry or schedule a discussion.',
            'Reviews & Feedback Submissions: Name, role/title, optional organisation, and feedback message—collected to evaluate and display verified reviews or respectful feedback after moderation review.',
            'Comment Appeals & Abuse Reports: Reason for appeal or report, optional context notes, and an anonymized cryptographic client hash used strictly for rate-limiting and repeat-offender spam prevention.',
            'Newsletter / Portfolio Updates: Name (optional) and email address—collected only when you explicitly consent via checkbox or subscription modal to receive occasional portfolio updates, with a one-click unsubscribe token.',
            'Optional analytics: If you choose “Accept Analytics”, a random browser identifier and aggregate visitor, page/section, resume-action, and performance counts may be recorded. These measurements are not sent when analytics consent has not been granted.',
          ],
        },
        {
          heading: '3. Automated Screening & Third-Party Services',
          paragraphs: [
            'Submitted feedback comments and appeals undergo automated rule-based and optional server-side text safety screening (which may pass comment text—without your email address—to the configured Gemini API solely for abuse/spam classification).',
            'Optional Google Analytics is loaded only when configured by the owner and after you select “Accept Analytics”. Contact, newsletter, and other form data is held in the server-side portfolio store; email content may be sent through the delivery provider configured by the owner. Comment text may be sent to Gemini for abuse classification when that server integration is configured.',
            'Information is not sold or shared with advertisers. Hosting, email, OAuth, and moderation providers may process information needed to deliver their respective services; their own policies also apply.',
          ],
        },
        {
          heading: '4. Privacy Requests',
          paragraphs: [
            'You may contact the owner to ask about or request a correction or deletion of information you submitted. Requests are reviewed individually; this statement does not promise a particular legal outcome or response deadline.',
          ],
          bullets: [
            'You can unsubscribe from newsletter emails using the link in a campaign and change or withdraw analytics consent through the cookie preferences control.',
            'For a data question or removal request, email the owner with the address used for the submission and enough detail to locate the record.',
            `Privacy contact: ${safeEmail}. Please do not include passwords, financial details, or other sensitive information in a request.`,
          ],
        },
      ],
    },
    {
      slug: 'terms-and-conditions',
      title: 'Terms & Conditions',
      shortTitle: 'Terms & Conditions',
      summary:
        'Governs access to and permitted use of this personal portfolio, academic credentials overview, enquiry submissions, and community conduct.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Acceptance of Terms',
          paragraphs: [
            `By accessing or using this portfolio website operated by ${safeName}, you agree to these Terms & Conditions. If you do not agree with any part of these terms, please discontinue use of the site.`,
          ],
        },
        {
          heading: '2. Permitted Personal & Evaluation Use',
          paragraphs: [
            'You are welcome to browse portfolio sections, read published case studies and insights, view the linked FlipLink CV, and submit legitimate academic, internship, project, or professional enquiries.',
          ],
        },
        {
          heading: '3. Prohibited Conduct',
          paragraphs: [
            'While using this site, you agree not to:',
          ],
          bullets: [
            'Attempt unauthorized access to administrative endpoints (/admin, /api/admin/*), authentication sessions, or server files.',
            'Submit automated spam, malicious URLs, scripts, abusive/vulgar language, hate speech, impersonation, or fraudulent enquiries.',
            'Scrape, mirror, or republish personal portfolio material as your own work.',
          ],
        },
        {
          heading: '4. Non-Binding Communications & Governing Law',
          paragraphs: [
            'Submitting a contact message, meeting request, or internship/job enquiry does not create a binding employment, consulting, or partnership agreement. Any formal engagement requires separate mutual written confirmation.',
            'These Terms are governed by the laws of India.',
          ],
        },
      ],
    },
    {
      slug: 'cookie-policy',
      title: 'Cookie Policy',
      shortTitle: 'Cookie Policy',
      summary:
        'Details the exact cookies, localStorage keys, and sessionStorage markers implemented on this portfolio, along with live controls to manage non-essential analytics.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. How Cookies & Browser Storage Are Used',
          paragraphs: [
            'This portfolio minimizes browser storage and avoids advertising trackers. Only strictly functional browser items and user-approved analytics preferences are stored.',
          ],
        },
        {
          heading: '2. Strictly Necessary Cookies & Functional Storage',
          paragraphs: [
            'The following items are essential for core functionality and security and do not require marketing consent:',
          ],
          bullets: [
            'am_admin_session (HttpOnly Cookie, 12-hour expiry): Set when the portfolio owner signs into the protected Admin Dashboard. Not set for public visitors.',
            'am_theme (localStorage): Remembers your Dark or Light mode visual preference.',
            'am_language (localStorage): Remembers your English (EN) or हिन्दी (हि) interface language preference.',
            'am_analytics_consent (localStorage): Remembers whether you selected “Accept Analytics” or “Essential Only”.',
            'am_unique_visitor_id (localStorage): Random browser identifier created only after you accept analytics, used to avoid double-counting that browser in aggregate visitor counts.',
            'am_visitor_email / am_visitor_name / am_thankyou_sent / am_subscribe_choice (sessionStorage & localStorage): Temporarily stored only when you voluntarily enter your email in a form or respond to the update prompt.',
          ],
        },
        {
          heading: '3. Optional Analytics & Performance Diagnostics',
          paragraphs: [
            'Visitor counts, page/section events, resume-action events, Core Web Vitals, and optional Google Analytics are sent only after you select “Accept Analytics”. Google Analytics also requires a Measurement ID configured by the owner.',
            'If you choose “Essential Only”, these analytics requests are not sent. You can change your preference using the cookie preferences control in the site footer.',
          ],
        },
      ],
    },
    {
      slug: 'disclaimer',
      title: 'Disclaimer',
      shortTitle: 'Disclaimer',
      summary:
        'Clarifies the informational, academic, and personal nature of this portfolio website and sets expectations regarding accuracy and reliance.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Informational & Academic Nature',
          paragraphs: [
            `All biographies, essays, coursework notes, case studies, and personal reflections presented on this website are published by ${safeName} strictly for informational, academic, and career-networking purposes.`,
          ],
        },
        {
          heading: '2. No Professional Advisory Relationship',
          paragraphs: [
            'Ideas, management perspectives, and commentary published in Ideas & Insights reflect personal student learning and viewpoints only. Nothing on this site constitutes formal legal, financial, investment, tax, or corporate consulting advice.',
          ],
        },
        {
          heading: '3. Accuracy & Current Status',
          paragraphs: [
            'Every effort is made to keep academic credentials, leadership dates, and profile facts accurate and verified without exaggeration. Details may be updated periodically as coursework and initiatives progress.',
          ],
        },
      ],
    },
    {
      slug: 'copyright-intellectual-property',
      title: 'Copyright & Intellectual Property',
      shortTitle: 'Copyright & IP',
      summary:
        'Establishes ownership of original portfolio text, layouts, and photography, and respects third-party institutional and platform trademarks.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Portfolio Ownership',
          paragraphs: [
            `Unless explicitly noted otherwise, all original written content, personal essays, project write-ups, photography, and downloadable or linked personal CV materials on this website are the intellectual property of ${safeName}.`,
          ],
        },
        {
          heading: '2. Permissible Reference',
          paragraphs: [
            'Recruiters, faculty members, institutions, and prospective collaborators may view, quote briefly with attribution, or evaluate the linked FlipLink CV for genuine academic or opportunity review.',
            'Wholesale copying, commercial redistribution, or misleading impersonation using personal photos or content from this portfolio is prohibited.',
          ],
        },
        {
          heading: '3. Third-Party Names & Trademarks',
          paragraphs: [
            'Institutional names, programs, coursework titles, and external platforms referenced factually (such as Indian Institute of Management Udaipur, PM SHRI Kendriya Vidyalaya IIM Lucknow, Harvard ManageMentor, FlipLink, LinkedIn, or GitHub) remain the trademarks and property of their respective owners and are mentioned solely for accurate biographical identification.',
          ],
        },
      ],
    },
    {
      slug: 'ai-assistant-disclaimer',
      title: 'AI Assistant & Automated Systems Disclaimer',
      shortTitle: 'AI Disclaimer',
      summary:
        'Transparently states that no public AI chatbot is active on this site and explains how server-side automated safety screening works for submitted comments.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Current Status of Public AI Chatbot',
          paragraphs: [
            'This portfolio currently does NOT operate an active public AI chatbot or conversational AI assistant on visitor pages. All biographical information, leadership records, projects, and CV links shown are authored directly by the owner.',
            'Should an interactive AI assistant be re-enabled in the future, clear real-time notices will identify AI-generated responses and advise visitors not to submit sensitive personal or confidential data.',
          ],
        },
        {
          heading: '2. Automated Comment & Spam Moderation',
          paragraphs: [
            'This website DOES use automated server-side content safety checks (combining deterministic multilingual rules and optional Gemini API text classification when configured by the server administrator) strictly on visitor-submitted reviews, feedback comments, and moderation appeals.',
          ],
          bullets: [
            'Purpose: Automatically screen out abusive words, hate speech, threats, harassment, phishing links, and spam before public display.',
            'Data Minimization: Only the submitted author display name and comment text are evaluated for safety classification; private contact emails from separate contact forms are never passed to comment moderation AI.',
            'Human Review & Appeals: Automated filtering can occasionally misclassify context. If a respectful comment is held, the visitor may submit an appeal directly for manual review by the Portfolio Owner.',
          ],
        },
      ],
    },
    {
      slug: 'contact-communication-policy',
      title: 'Contact & Communication Policy',
      shortTitle: 'Contact Policy',
      summary:
        'Explains how messages, meeting requests, and opportunity enquiries submitted through forms, email, or WhatsApp are handled.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Official Communication Channels',
          paragraphs: [
            `Visitors may connect with ${safeName} through the Contact section forms (Send a Message, Book a Meeting, Job / Opportunity Enquiry), direct email (${safeEmail}), LinkedIn, or the listed phone/WhatsApp channel.`,
          ],
        },
        {
          heading: '2. How Your Submission Is Used',
          paragraphs: [
            'Details entered into contact, meeting, or enquiry forms are stored in the owner’s server-side portfolio data store so the owner can review and reply to your inquiry. Email notifications depend on the provider configured for the site.',
            'Your submission is protected by human-verification spam checks and server-side rate limiting. Optional reply-by-email links (mailto:) open your own email client only when you click them.',
          ],
        },
        {
          heading: '3. Response Expectations & Respectful Conduct',
          paragraphs: [
            'Messages are answered on a best-effort basis alongside academic commitments. Spam, automated solicitation, abusive messages, or repetitive uninvited pitches may be blocked or discarded without reply.',
          ],
        },
      ],
    },
    {
      slug: 'data-retention-deletion-policy',
      title: 'Data Retention & Deletion Policy',
      shortTitle: 'Data Retention',
      summary:
        'Specifies how long each category of visitor data is kept and provides clear instructions for requesting permanent data erasure.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Retention Schedules by Data Category',
          paragraphs: [
            'The portfolio does not currently implement automatic deletion schedules for form submissions or newsletter records. The owner should review and remove records when they are no longer needed; backups or third-party providers may retain copies under their own practices.',
          ],
          bullets: [
            'Contact Messages, Meeting Requests & Opportunity Enquiries: Stored server-side for owner review; no automatic expiry is currently implemented.',
            'Approved Reviews & Testimonials: Displayed publicly while approved. Other submissions and moderation records are held in the server-side data store; no automatic expiry is currently implemented.',
            'Newsletter Subscriptions: Unsubscribe changes the subscription status and suppresses future campaigns; it does not automatically erase the record.',
            'Analytics: Daily visitor and page-view buckets are limited to 90 days by the server. Aggregate lifetime totals and some weekly history may remain longer.',
          ],
        },
        {
          heading: '2. How to Request Data Access or Deletion',
          paragraphs: [
            `To request correction or deletion, email ${safeEmail} from the address used in your submission or provide enough information to identify the record.`,
            'The owner will review requests and explain any limits. Removing a record from the active portfolio store may not remove copies already present in backups, email accounts, or third-party provider systems.',
          ],
        },
      ],
    },
    {
      slug: 'accessibility-statement',
      title: 'Accessibility Statement',
      shortTitle: 'Accessibility',
      summary:
        'Outlines implemented inclusive design practices across desktop, tablet, and mobile devices and provides a channel to report accessibility barriers.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Implemented Accessibility Measures',
          paragraphs: [
            'This portfolio is built with practical accessibility features intended to make content readable and navigable across desktop, tablet, and mobile viewports:',
          ],
          bullets: [
            'Semantic HTML landmarks (<main>, <nav>, <footer>, heading hierarchy) and descriptive button/link labels.',
            'Keyboard navigation support across links, interactive tabs, quick search (Ctrl/Cmd + K), and Escape-key dismissal for open dialogs.',
            'High-contrast Dark and Light theme modes plus bilingual English / हिन्दी interface switching.',
            'Responsive layouts and clear focus outlines for keyboard focus visibility.',
          ],
        },
        {
          heading: '2. Honest Scope & Feedback',
          paragraphs: [
            'While care is taken to follow recognized web accessibility best practices, this personal website has not undergone formal third-party WCAG certification or external legal audit.',
            `If you encounter any barrier while reading content or using a screen reader/assistive tool, please write to ${safeEmail} so the issue can be improved.`,
          ],
        },
      ],
    },
    {
      slug: 'external-links-disclaimer',
      title: 'External Links Disclaimer',
      shortTitle: 'External Links',
      summary:
        'Clarifies responsibility regarding third-party links such as FlipLink CV, LinkedIn, GitHub, Instagram, or project references.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Third-Party Websites & Services',
          paragraphs: [
            'This portfolio contains outbound links to external platforms operated independently of the Portfolio Owner, including LinkedIn, FlipLink (for viewing the official CV), WhatsApp, and optional GitHub, Instagram, or project reference links.',
          ],
        },
        {
          heading: '2. No Control Over External Practices',
          paragraphs: [
            'Once you leave this website via an external link, your browsing and data are governed exclusively by the privacy policies, cookie rules, and terms of service of that external platform.',
            'Inclusion of an external link does not imply ownership of or ongoing responsibility for third-party content or availability.',
          ],
        },
      ],
    },
  ];
}
