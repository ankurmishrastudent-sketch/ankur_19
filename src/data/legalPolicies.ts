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
        'Explains what personal data is collected when you interact with this portfolio, why it is processed, your rights under India’s Digital Personal Data Protection (DPDP) framework, and how to request correction or deletion.',
      effectiveDate: POLICY_EFFECTIVE_DATE,
      lastUpdated: POLICY_LAST_UPDATED,
      blocks: [
        {
          heading: '1. Scope & Data Fiduciary Context',
          paragraphs: [
            `This Privacy Policy describes how personal data is collected, stored, and used on the personal portfolio website owned and operated individually by ${safeName} (“I”, “me”, or “the Portfolio Owner”).`,
            'This website is an independent student and personal portfolio—not a corporate entity or registered commercial service. Where Indian privacy law applies, including principles aligned with the Digital Personal Data Protection Act, 2023 (DPDP Act), data is processed strictly on the basis of your voluntary submission, explicit consent (where requested), or legitimate site-security administration.',
          ],
        },
        {
          heading: '2. Personal Data Collected & Purpose',
          paragraphs: [
            'I practice data minimization and collect only information you intentionally submit or technical preferences stored locally in your browser:',
          ],
          bullets: [
            'Contact, Meeting & Opportunity Forms: Name, email address, optional phone/WhatsApp number, organisation/role details (if entered), preferred meeting date/time, subject, and message—collected solely to read and reply to your enquiry or schedule a discussion.',
            'Reviews & Feedback Submissions: Name, role/title, optional organisation, and feedback message—collected to evaluate and display verified reviews or respectful feedback after moderation review.',
            'Comment Appeals & Abuse Reports: Reason for appeal or report, optional context notes, and an anonymized cryptographic client hash used strictly for rate-limiting and repeat-offender spam prevention.',
            'Newsletter / Portfolio Updates: Name (optional) and email address—collected only when you explicitly consent via checkbox or subscription modal to receive occasional portfolio updates, with a one-click unsubscribe token.',
            'Aggregate Visit & Diagnostic Counts: Anonymous session IDs generated in your browser and aggregate page/section counters used solely to measure portfolio traffic and site performance without identifying individuals.',
          ],
        },
        {
          heading: '3. Automated Screening & Third-Party Services',
          paragraphs: [
            'Submitted feedback comments and appeals undergo automated rule-based and optional server-side text safety screening (which may pass comment text—without your email address—to the configured Gemini API solely for abuse/spam classification).',
            'Optional external analytics (such as Google Analytics, only if configured by the site owner via VITE_GA_MEASUREMENT_ID) remain completely blocked unless you explicitly select “Accept Analytics” in the Cookie & Analytics Consent banner.',
            'I never sell, rent, trade, or share visitor personal details with advertisers, data brokers, or unrelated third parties.',
          ],
        },
        {
          heading: '4. Your Rights Under India DPDP Principles',
          paragraphs: [
            'In alignment with applicable Indian data protection principles, you may exercise the following rights regarding personal data you submitted here:',
          ],
          bullets: [
            'Right to Access Information: Request a summary of personal data associated with your email or submission.',
            'Right to Correction & Erasure: Request correction of inaccurate details or permanent deletion of your messages, enquiries, meeting requests, newsletter record, or submitted reviews.',
            'Right to Withdraw Consent: Unsubscribe from update emails at any time or change your browser analytics preference from “Accept Analytics” back to “Essential Only”.',
            `Grievance & Privacy Contact: Email ${safeEmail} with the subject “Privacy / Data Request” and relevant details; requests are reviewed directly by ${safeName}.`,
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
            'am_admin_session (HttpOnly Cookie, 24-hour expiry): Set strictly when the portfolio owner signs into the protected Admin Dashboard. Not set for public visitors.',
            'am_theme (localStorage): Remembers your Dark or Light mode visual preference.',
            'am_language (localStorage): Remembers your English (EN) or हिन्दी (हि) interface language preference.',
            'am_analytics_consent (localStorage): Remembers whether you selected “Accept Analytics” or “Essential Only”.',
            'am_unique_visitor_id (localStorage): Random anonymous session token used to avoid double-counting the same browser session in the aggregate Visitor counter.',
            'am_visitor_email / am_visitor_name / am_thankyou_sent / am_subscribe_choice (sessionStorage & localStorage): Temporarily stored only when you voluntarily enter your email in a form or respond to the update prompt.',
          ],
        },
        {
          heading: '3. Optional Analytics & Performance Diagnostics',
          paragraphs: [
            'Non-essential performance diagnostics (Core Web Vitals speed timings sent anonymously via /api/analytics/vitals) and optional Google Analytics (only active if a Measurement ID is configured by the owner) are executed ONLY if you click “Accept Analytics”.',
            'If you choose “Essential Only”, optional Google Analytics scripts and non-essential performance beacons do not load. You can update or reset your preference below at any time.',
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
            'Details entered into contact, meeting, or enquiry forms are stored securely in the owner’s private inbox store solely to evaluate your inquiry and reply directly to you.',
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
            'Personal data is retained only for as long as necessary to fulfill the purpose for which it was collected or to maintain site security:',
          ],
          bullets: [
            'Contact Messages, Meeting Requests & Opportunity Enquiries: Retained in the owner’s private portfolio inbox until the conversation is concluded or you request deletion, whichever is earlier (reviewed periodically).',
            'Approved Reviews & Testimonials: Displayed on the site while relevant or until you request removal.',
            'Flagged / Rejected Comments & Moderation Logs: Retained temporarily alongside anonymized actor hashes solely to prevent repeat abuse and review submitted appeals.',
            'Newsletter Subscriptions: Retained until you click Unsubscribe in any update, submit your email in the Unsubscribe panel, or request deletion.',
            'Aggregate Visitor & Analytics Counts: Stored purely as anonymous daily/weekly counts without personal identities.',
          ],
        },
        {
          heading: '2. How to Request Data Access or Deletion',
          paragraphs: [
            `You may request permanent deletion or correction of any personal record at any time by emailing ${safeEmail} from the email address used in your submission (or identifying your review/message details).`,
            'Verified deletion requests are honored promptly by permanently removing the record from the portfolio data store, except where limited anonymized security logs must remain temporarily to prevent active abuse.',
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
