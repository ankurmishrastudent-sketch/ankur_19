import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type SupportedLanguage = 'en' | 'hi';

export interface LanguageOption {
  code: SupportedLanguage;
  shortLabel: string;
  nativeName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English' },
  { code: 'hi', shortLabel: 'हि', nativeName: 'हिन्दी' },
];

const STORAGE_KEY = 'am_language';

export interface TranslationBundle {
  localeTag: string;
  languageLabel: string;
  chooseLanguage: string;
  nav: Record<string, string>;
  ctaBookMeeting: string;
  hero: {
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    lightMode: string;
    darkMode: string;
    availabilityHeading: string;
    interestsHeading: string;
    viewCv: string;
    downloadCv: string;
    exploreWork: string;
    viewProjects: string;
    bookMeeting: string;
    letsConnect: string;
    contactMe: string;
    dossierTitle: string;
    highlightsHeading: string;
    linkedinProfile: string;
    recruiterMode: string;
  };
  internship: {
    kicker: string;
    title: string;
    subtitle: string;
    badgeLabel: string;
    headline: string;
    description: string;
    ctaButton: string;
  };
  internshipTracker: {
    kicker: string;
    title: string;
    subtitle: string;
    statusLabel: string;
    headline: string;
    description: string;
    ctaLabel: string;
  };
  about: {
    approach: string;
    careerInterests: string;
    strengths: string;
    expertiseAreas: string;
  };
  resume: {
    lastUpdated: string;
    previewCv: string;
    downloadCv: string;
    openCv: string;
    embeddedViewer: string;
    flipLinkViewer: string;
    fullProfilePdf: string;
    printDossier: string;
    fallbackBlocked: string;
    fallbackDefault: string;
    openFlipLink: string;
    directDownload: string;
  };
  palette: {
    searchLabel: string;
    placeholder: string;
    noResults: string;
    hintNav: string;
    actionsGroup: string;
    sectionsGroup: string;
    pagesGroup: string;
    credentialsGroup: string;
    competitionsGroup: string;
    skillsGroup: string;
    journeyGroup: string;
    articlesGroup: string;
    switchThemeSub: string;
    printSub: string;
  };
  contact: {
    kicker: string;
    title: string;
    subtitle: string;
    callNow: string;
    whatsapp: string;
    emailMe: string;
    linkedin: string;
    saveVcard: string;
    availability: string;
    emailLabel: string;
    locationLabel: string;
    shareSubscribe: string;
    qrAndNewsletter: string;
    qrCode: string;
    hideQr: string;
    share: string;
    copied: string;
    scanPrefix: string;
    downloadQr: string;
    subscribeHint: string;
    subscribeBtn: string;
    bookTabTitle: string;
    contactTabTitle: string;
    bookSubPrefix: string;
    contactSubPrefix: string;
    contactTabBtn: string;
    yourName: string;
    emailAddress: string;
    subject: string;
    message: string;
    sendMessage: string;
    sending: string;
    orBookMeeting: string;
    reqName: string;
    reqEmail: string;
    reqDate: string;
    reqTime: string;
    reqPurpose: string;
    requestMeeting: string;
    requestingSlot: string;
  };
  subscribePrompt: {
    kicker: string;
    title: string;
    subtitle: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    subscribeAction: string;
    denyAction: string;
    subscribing: string;
    invalidEmail: string;
    successMessage: string;
    closeAria: string;
  };
  footer: {
    usefulLinks: string;
    feedback: string;
    websitePolicies: string;
    contactUs: string;
    help: string;
    sitemap: string;
    followUs: string;
    contentOwnedPrefix: string;
    designedDevelopedPrefix: string;
    independentSite: string;
    lastUpdated: string;
    visitors: string;
    visitorShort: string;
    trustBadgeLine: string;
    privacy: string;
    terms: string;
    adminSignIn: string;
    backToHome: string;
  };
  notFound: {
    kicker: string;
    title: string;
    descriptionPrefix: string;
    returnBtn: string;
  };
}

const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    localeTag: 'en-IN',
    languageLabel: 'Language',
    chooseLanguage: 'Choose language',
    nav: {
      Home: 'Home',
      'About Me': 'About',
      About: 'About',
      Interests: 'Interests',
      Education: 'Education',
      'Skills & Expertise': 'Skills',
      Skills: 'Skills',
      Leadership: 'Leadership',
      Achievements: 'Achievements',
      'My Projects': 'Projects',
      Projects: 'Projects',
      'Blog & Insights': 'Insights',
      Blog: 'Insights',
      'My Learning Journey': 'Journey',
      Journey: 'Journey',
      'Resume / CV': 'Resume',
      Resume: 'Resume',
      'Contact Me': 'Contact',
      Contact: 'Contact',
      'Book a Meeting': 'Book a Meeting',
    },
    ctaBookMeeting: 'Book a Meeting',
    hero: {
      goodMorning: 'Good Morning',
      goodAfternoon: 'Good Afternoon',
      goodEvening: 'Good Evening',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      availabilityHeading: 'Executive Focus',
      interestsHeading: 'Core Interests',
      viewCv: 'View FlipLink CV',
      downloadCv: 'View FlipLink CV',
      exploreWork: 'Explore My Journey',
      viewProjects: 'Explore My Journey',
      bookMeeting: 'Book a Meeting',
      letsConnect: 'Contact',
      contactMe: 'Contact',
      dossierTitle: 'Executive Profile',
      highlightsHeading: 'Verified Core Focus',
      linkedinProfile: 'LinkedIn',
      recruiterMode: 'Recruiter Mode',
    },
    internship: {
      kicker: '04. Internship & Availability',
      title: 'Soon available for internship',
      subtitle: 'Actively open to internship opportunities, analytical research, and collaborative projects.',
      badgeLabel: 'Internship Availability',
      headline: 'Soon available for internship',
      description:
        'Actively open to internship opportunities, startup projects, and professional collaborations. Schedule a meeting or send a direct message below to connect.',
      ctaButton: 'Book a Meeting',
    },
    internshipTracker: {
      kicker: '04. Internship Experience',
      title: 'Where I Am Interning',
      subtitle: 'Updates on where I am doing my internship will be posted in this section.',
      statusLabel: 'Internship Update',
      headline: 'Soon available for internship',
      description:
        'I will share live updates on where I am doing my internship, my role, and key learnings right here soon.',
      ctaLabel: 'Get in Touch',
    },
    about: {
      approach: 'My Philosophy',
      careerInterests: 'Academic & Career Focus',
      strengths: 'Core Strengths',
      expertiseAreas: 'Areas of Interest & Learning',
    },
    resume: {
      lastUpdated: 'Last updated',
      previewCv: 'Interactive Resume',
      downloadCv: 'Open FlipLink CV',
      openCv: 'Open FlipLink CV',
      embeddedViewer: 'Interactive Resume',
      flipLinkViewer: 'FlipLink CV',
      fullProfilePdf: 'FlipLink CV',
      printDossier: 'Print Resume',
      fallbackBlocked:
        'If your browser blocks embedded external viewers, open the official FlipLink CV in a new tab.',
      fallbackDefault:
        'Viewing the official FlipLink CV. You can also open it directly in a new tab for mobile full-screen reading.',
      openFlipLink: 'Open FlipLink CV',
      directDownload: 'Open FlipLink CV',
    },
    palette: {
      searchLabel: 'Quick Search',
      placeholder: 'Search sections, skills, projects, journey, blog insights...',
      noResults: 'No matching portfolio items found.',
      hintNav: 'Use ↑↓ arrows and Enter to jump',
      actionsGroup: 'Quick Actions',
      sectionsGroup: 'Sections',
      pagesGroup: 'Custom Pages',
      credentialsGroup: 'Credentials',
      competitionsGroup: 'Focus Areas',
      skillsGroup: 'Skills & Expertise',
      journeyGroup: 'My Learning Journey',
      articlesGroup: 'Blog & Insights',
      switchThemeSub: 'Toggle dark and light mode',
      printSub: 'Open print-ready portfolio summary',
    },
    contact: {
      kicker: '11. Contact & Book a Meeting',
      title: "Let's Connect",
      subtitle:
        'Reach out directly via Call, WhatsApp, Email, LinkedIn, or schedule a conversation using Book a Meeting.',
      callNow: 'Call Now',
      whatsapp: 'WhatsApp',
      emailMe: 'Email Me',
      linkedin: 'LinkedIn',
      saveVcard: 'Save Contact',
      availability: 'Availability',
      emailLabel: 'Email',
      locationLabel: 'Location',
      shareSubscribe: 'Share & Save Card',
      qrAndNewsletter: 'Portfolio QR Code & vCard',
      qrCode: 'QR Code',
      hideQr: 'Hide QR',
      share: 'Share',
      copied: 'Copied',
      scanPrefix: 'Scan to open portfolio directly on mobile —',
      downloadQr: 'Download QR Image',
      subscribeHint: 'Subscribe to occasional blog insights & milestone updates:',
      subscribeBtn: 'Subscribe',
      bookTabTitle: 'Book a Meeting',
      contactTabTitle: 'Send a Message',
      bookSubPrefix: 'Request a preferred date & time — sent straight to',
      contactSubPrefix: 'Delivered directly to',
      contactTabBtn: 'Contact Form',
      yourName: 'Your Name',
      emailAddress: 'Email Address',
      subject: 'Subject',
      message: 'Message',
      sendMessage: 'Send Message',
      sending: 'Sending...',
      orBookMeeting: 'Or Book a Meeting',
      reqName: 'Name *',
      reqEmail: 'Email *',
      reqDate: 'Preferred Date *',
      reqTime: 'Preferred Time *',
      reqPurpose: 'Meeting Purpose *',
      requestMeeting: 'Request Meeting',
      requestingSlot: 'Requesting Slot...',
    },
    subscribePrompt: {
      kicker: 'Portfolio Updates',
      title: 'Stay connected with updates?',
      subtitle:
        'Subscribe to receive new blog insights, portfolio milestones, and a thank-you note when you leave.',
      namePlaceholder: 'Your name (optional)',
      emailPlaceholder: 'Enter your email address',
      subscribeAction: 'Subscribe',
      denyAction: 'Deny',
      subscribing: 'Subscribing...',
      invalidEmail: 'Please enter a valid email address.',
      successMessage: 'Subscribed! Thank you for joining.',
      closeAria: 'Dismiss subscription prompt',
    },
    footer: {
      usefulLinks: 'Useful Links',
      feedback: 'Feedback',
      websitePolicies: 'Website Policies',
      contactUs: 'Contact Us',
      help: 'Help',
      sitemap: 'Sitemap',
      followUs: 'Follow Us',
      contentOwnedPrefix: 'Content Owned by',
      designedDevelopedPrefix: 'Designed, Developed & Hosted Independently for',
      independentSite: 'Verified Personal Portfolio',
      lastUpdated: 'Last Updated',
      visitors: 'Total Visitors',
      visitorShort: 'Visitor',
      trustBadgeLine: 'Secure, Responsive & Accessible Personal Portfolio · English & हिन्दी',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      adminSignIn: 'Admin Sign In',
      backToHome: 'Back to Portfolio Home',
    },
    notFound: {
      kicker: 'Error 404',
      title: 'Page Not Found',
      descriptionPrefix: 'The page you requested does not exist on this portfolio.',
      returnBtn: 'Return to Portfolio',
    },
  },
  hi: {
    localeTag: 'hi-IN',
    languageLabel: 'भाषा',
    chooseLanguage: 'भाषा चुनें',
    nav: {
      Home: 'होम',
      Introduction: 'परिचय',
      'About Me': 'परिचय',
      About: 'परिचय',
      Interests: 'रुचियां',
      Education: 'शिक्षा',
      'Skills & Expertise': 'कौशल',
      Skills: 'कौशल',
      Leadership: 'नेतृत्व',
      'Tech Stack': 'टेक स्टैक',
      'My Projects': 'प्रोजेक्ट्स',
      Projects: 'प्रोजेक्ट्स',
      Achievements: 'उपलब्धियां',
      Innovation: 'नवाचार',
      Vision: 'दृष्टिकोण',
      'Blog & Insights': 'ब्लॉग',
      Blog: 'ब्लॉग',
      'My Learning Journey': 'लर्निंग सफर',
      Journey: 'सफर',
      'Resume / CV': 'रिज्यूमे / CV',
      Resume: 'रिज्यूमे',
      'Contact Me': 'संपर्क',
      Contact: 'संपर्क',
      'Book a Meeting': 'मीटिंग बुक करें',
    },
    ctaBookMeeting: 'मीटिंग बुक करें',
    hero: {
      goodMorning: 'सुप्रभात',
      goodAfternoon: 'नमस्कार',
      goodEvening: 'शुभ संध्या',
      lightMode: 'लाइट मोड',
      darkMode: 'डार्क मोड',
      availabilityHeading: 'करियर दिशा',
      interestsHeading: 'प्रमुख रुचियां',
      viewCv: 'FlipLink CV देखें',
      downloadCv: 'FlipLink CV देखें',
      exploreWork: 'मेरा सफर देखें',
      viewProjects: 'मेरा सफर देखें',
      bookMeeting: 'मीटिंग बुक करें',
      letsConnect: 'संपर्क करें',
      contactMe: 'संपर्क करें',
      dossierTitle: 'प्रबंधन प्रोफ़ाइल',
      highlightsHeading: 'प्रमुख फोकस और शैक्षणिक प्रोफ़ाइल',
      linkedinProfile: 'LinkedIn',
      recruiterMode: 'रिक्रूटर मोड',
    },
    internship: {
      kicker: '04. इंटर्नशिप और उपलब्धता',
      title: 'Soon available for internship',
      subtitle: 'इंटर्नशिप अवसरों, व्यावसायिक शोध और सहयोग के लिए जल्द उपलब्ध।',
      badgeLabel: 'इंटर्नशिप उपलब्धता',
      headline: 'Soon available for internship',
      description:
        'मैं इंटर्नशिप अवसरों, प्रोजेक्ट्स और व्यावसायिक सहयोग के लिए सक्रिय रूप से खुला हूँ। जुड़ने के लिए नीचे मीटिंग बुक करें या सीधा संदेश भेजें।',
      ctaButton: 'मीटिंग बुक करें',
    },
    internshipTracker: {
      kicker: '04. इंटर्नशिप अनुभव',
      title: 'मैं कहाँ इंटर्नशिप कर रहा हूँ',
      subtitle: 'मैं अपनी इंटर्नशिप कहाँ कर रहा हूँ, इसका अपडेट जल्द ही इस सेक्शन में दूँगा।',
      statusLabel: 'इंटर्नशिप अपडेट',
      headline: 'Soon available for internship',
      description:
        'मैं अपनी इंटर्नशिप कहाँ कर रहा हूँ — कंपनी, भूमिका और प्रमुख अनुभवों का अपडेट जल्द ही यहाँ साझा करूँगा।',
      ctaLabel: 'संपर्क करें',
    },
    about: {
      approach: 'मेरा दृष्टिकोण',
      careerInterests: 'करियर रुचियां और लक्ष्य',
      strengths: 'प्रमुख क्षमताएं',
      expertiseAreas: 'रुचि और सीखने के क्षेत्र',
    },
    resume: {
      lastUpdated: 'अंतिम अपडेट',
      previewCv: 'इंटरैक्टिव रिज्यूमे',
      downloadCv: 'FlipLink CV खोलें',
      openCv: 'FlipLink CV खोलें',
      embeddedViewer: 'इंटरैक्टिव रिज्यूमे',
      flipLinkViewer: 'FlipLink CV',
      fullProfilePdf: 'FlipLink CV',
      printDossier: 'रिज्यूमे प्रिंट करें',
      fallbackBlocked:
        'यदि आपका ब्राउज़र एम्बेडेड व्यूअर को रोकता है, तो आधिकारिक FlipLink CV नए टैब में खोलें।',
      fallbackDefault:
        'आधिकारिक FlipLink CV देख रहे हैं। मोबाइल पर फुल-स्क्रीन देखने के लिए नए टैब में खोलें।',
      openFlipLink: 'FlipLink CV खोलें',
      directDownload: 'FlipLink CV खोलें',
    },
    palette: {
      searchLabel: 'त्वरित खोज',
      placeholder: 'कौशल, प्रोजेक्ट्स, सफर, ब्लॉग या सेक्शन खोजें...',
      noResults: 'कोई मेल खाने वाला परिणाम नहीं मिला।',
      hintNav: 'चुनने के लिए ↑↓ और Enter का उपयोग करें',
      actionsGroup: 'त्वरित क्रियाएं',
      sectionsGroup: 'मुख्य भाग',
      pagesGroup: 'अतिरिक्त पृष्ठ',
      credentialsGroup: 'विवरण',
      competitionsGroup: 'फोकस क्षेत्र',
      skillsGroup: 'कौशल और विशेषज्ञता',
      journeyGroup: 'मेरा लर्निंग सफर',
      articlesGroup: 'ब्लॉग और लेख',
      switchThemeSub: 'लाइट और डार्क थीम बदलें',
      printSub: 'प्रिंट करने योग्य प्रोफ़ाइल सारांश खोलें',
    },
    contact: {
      kicker: '11. संपर्क और मीटिंग बुकिंग',
      title: 'आइए जुड़ें',
      subtitle:
        'कॉल, व्हाट्सएप, ईमेल, LinkedIn के माध्यम से सीधे संपर्क करें या मीटिंग बुक करें।',
      callNow: 'अभी कॉल करें',
      whatsapp: 'व्हाट्सएप',
      emailMe: 'ईमेल करें',
      linkedin: 'LinkedIn',
      saveVcard: 'संपर्क सहेजें',
      availability: 'उपलब्धता',
      emailLabel: 'ईमेल',
      locationLabel: 'स्थान',
      shareSubscribe: 'शेयर और सेव कार्ड',
      qrAndNewsletter: 'पोर्टफोलियो QR कोड और vCard',
      qrCode: 'QR कोड',
      hideQr: 'QR छिपाएं',
      share: 'शेयर करें',
      copied: 'कॉपी हो गया',
      scanPrefix: 'मोबाइल पर पोर्टफोलियो खोलने के लिए स्कैन करें —',
      downloadQr: 'QR इमेज डाउनलोड करें',
      subscribeHint: 'नए ब्लॉग लेख और अपडेट के लिए सब्सक्राइब करें:',
      subscribeBtn: 'सब्सक्राइब करें',
      bookTabTitle: 'मीटिंग बुक करें',
      contactTabTitle: 'संदेश भेजें',
      bookSubPrefix: 'पसंदीदा तारीख व समय चुनें — सीधा भेजा जाएगा:',
      contactSubPrefix: 'सीधे भेजा जाएगा:',
      contactTabBtn: 'संपर्क फ़ॉर्म',
      yourName: 'आपका नाम',
      emailAddress: 'ईमेल पता',
      subject: 'विषय',
      message: 'संदेश',
      sendMessage: 'संदेश भेजें',
      sending: 'भेजा जा रहा है...',
      orBookMeeting: 'या मीटिंग बुक करें',
      reqName: 'नाम *',
      reqEmail: 'ईमेल *',
      reqDate: 'पसंदीदा तारीख *',
      reqTime: 'पसंदीदा समय *',
      reqPurpose: 'मीटिंग का उद्देश्य *',
      requestMeeting: 'मीटिंग का अनुरोध करें',
      requestingSlot: 'अनुरोध भेजा जा रहा है...',
    },
    subscribePrompt: {
      kicker: 'पोर्टफोलियो अपडेट्स',
      title: 'क्या आप अपडेट के लिए सब्सक्राइब करना चाहेंगे?',
      subtitle:
        'नए ब्लॉग लेख और पोर्टफोलियो अपडेट पाने के लिए सब्सक्राइब करें, या अस्वीकार करने के लिए Deny चुनें।',
      namePlaceholder: 'आपका नाम (वैकल्पिक)',
      emailPlaceholder: 'अपना ईमेल पता दर्ज करें',
      subscribeAction: 'Subscribe (सब्सक्राइब)',
      denyAction: 'Deny (नहीं)',
      subscribing: 'सब्सक्राइब हो रहा है...',
      invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      successMessage: 'सब्सक्राइब हो गया! जुड़ने के लिए धन्यवाद।',
      closeAria: 'सूचना बंद करें',
    },
    footer: {
      usefulLinks: 'उपयोगी कड़ियाँ',
      feedback: 'प्रतिक्रिया (Feedback)',
      websitePolicies: 'वेबसाइट नीतियां',
      contactUs: 'संपर्क करें',
      help: 'सहायता (Help)',
      sitemap: 'साइटमैप (Sitemap)',
      followUs: 'फॉलो करें',
      contentOwnedPrefix: 'सामग्री स्वामित्व:',
      designedDevelopedPrefix: 'स्वतंत्र रूप से डिज़ाइन, विकसित एवं होस्ट किया गया:',
      independentSite: 'सत्यापित व्यक्तिगत पोर्टफोलियो',
      lastUpdated: 'अंतिम अपडेट',
      visitors: 'कुल आगंतुक',
      visitorShort: 'आगंतुक',
      trustBadgeLine: 'सुरक्षित, रिस्पॉन्सिव एवं सुगम व्यक्तिगत पोर्टफोलियो · English एवं हिन्दी',
      privacy: 'गोपनीयता नीति',
      terms: 'नियम और शर्तें',
      adminSignIn: 'एडमिन साइन इन',
      backToHome: 'मुख्य पोर्टफोलियो पर वापस जाएं',
    },
    notFound: {
      kicker: 'त्रुटि 404',
      title: 'पृष्ठ नहीं मिला',
      descriptionPrefix: 'आपके द्वारा खोजा गया पृष्ठ इस पोर्टफोलियो पर उपलब्ध नहीं है।',
      returnBtn: 'पोर्टफोलियो पर लौटें',
    },
  },
};

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationBundle;
  translateNavLabel: (rawLabel: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'hi') return saved;
    } catch {
      // Ignore storage access failure
    }
    return 'en';
  });

  const setLanguage = (lang: SupportedLanguage) => {
    const next: SupportedLanguage = lang === 'hi' ? 'hi' : 'en';
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write failure
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write failure
    }
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    const bundle = TRANSLATIONS[language];
    return {
      language,
      setLanguage,
      t: bundle,
      translateNavLabel: (rawLabel: string) => bundle.nav[rawLabel] || rawLabel,
    };
  }, [language]);

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      t: TRANSLATIONS.en,
      translateNavLabel: (rawLabel: string) => rawLabel,
    };
  }
  return ctx;
}
