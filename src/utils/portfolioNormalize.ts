import {
  DEFAULT_BUILT_IN_SECTIONS,
  DEFAULT_DESIGN,
  DEFAULT_FOOTER_CONTENT,
  DEFAULT_HERO_CONTENT,
  DEFAULT_INTERNSHIP_UPDATE,
  DEFAULT_NAVIGATION,
  DEFAULT_PORTFOLIO,
  OFFICIAL_CV_FLIPLINK_URL,
} from '../data/defaultPortfolio.ts';
import type {
  BlogCategory,
  BuiltInSectionId,
  BuiltInSectionSetting,
  CustomPage,
  CustomSection,
  DesignSettings,
  NavigationConfig,
  PortfolioData,
  PostCategory,
} from '../types/portfolio.ts';
import { sanitizeCssColor, slugifyPagePath } from './safeUrl.ts';

const VALID_BLOG_CATEGORIES: BlogCategory[] = [
  'Entrepreneurship',
  'Business & Management',
  'Marketing',
  'Technology & Innovation',
  'Student Life',
  'Personal Learning',
];

const VALID_POST_CATEGORIES: PostCategory[] = [
  'Update',
  'Thought',
  'Campus Life',
  'Announcement',
  'Business Insight',
  'LinkedIn Highlight',
  'Milestone',
];

function mapPostCategory(cat: unknown): PostCategory {
  if (typeof cat === 'string' && VALID_POST_CATEGORIES.includes(cat as PostCategory)) {
    return cat as PostCategory;
  }
  return 'Update';
}

function mapBlogCategory(cat: unknown): BlogCategory {
  if (typeof cat !== 'string') return 'Business & Management';
  if (VALID_BLOG_CATEGORIES.includes(cat as BlogCategory)) return cat as BlogCategory;
  const low = cat.toLowerCase();
  if (low.includes('entrepreneur') || low.includes('startup')) return 'Entrepreneurship';
  if (low.includes('brand') || low.includes('market')) return 'Marketing';
  if (low.includes('tech') || low.includes('ai') || low.includes('innov')) return 'Technology & Innovation';
  if (low.includes('student')) return 'Student Life';
  if (low.includes('case') || low.includes('personal') || low.includes('professional') || low.includes('leader')) {
    return 'Personal Learning';
  }
  return 'Business & Management';
}

export function mergeBuiltInSections(
  rawList?: Partial<BuiltInSectionSetting>[]
): BuiltInSectionSetting[] {
  const byId = new Map<BuiltInSectionId, BuiltInSectionSetting>();
  for (const def of DEFAULT_BUILT_IN_SECTIONS) {
    byId.set(def.id, { ...def });
  }
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (!item || !item.id || !byId.has(item.id)) continue;
      if (item.id === 'competitions') {
        byId.set(item.id, { ...byId.get(item.id)!, visible: false });
        continue;
      }
      if (item.id === 'certifications' && item.name === 'Certifications (Removed)') {
        byId.set(item.id, { ...byId.get(item.id)!, visible: true });
        continue;
      }
      const base = byId.get(item.id)!;
      const isLegacyServicesName =
        item.id === 'services' && item.name === 'Services & Pricing';
      const isLegacyServicesKicker =
        item.id === 'services' && item.kicker === '04. Professional Services';
      const isLegacyServicesTitle =
        item.id === 'services' && item.title === 'Management Advisory & Strategic Support';
      const isLegacyLeadershipTitle =
        item.id === 'leadership' && item.title === 'Institutional Stewardship & House Leadership';
      const isOldNumberedKicker =
        typeof item.kicker === 'string' && /^\d{2}\.\s/.test(item.kicker);
      const isLegacyDisabledInsights =
        (item.id === 'blog' && item.kicker === 'Insights & Notes' && item.visible === false) ||
        (item.id === 'journey' && item.kicker === 'Academic & Coursework Timeline' && item.visible === false);
      byId.set(item.id, {
        ...base,
        name:
          typeof item.name === 'string' && !isLegacyServicesName
            ? item.name
            : base.name,
        kicker:
          typeof item.kicker === 'string' &&
          !isLegacyServicesKicker &&
          !isOldNumberedKicker &&
          !isLegacyDisabledInsights
            ? item.kicker
            : base.kicker,
        title:
          typeof item.title === 'string' &&
          !isLegacyServicesTitle &&
          !isLegacyLeadershipTitle &&
          !isLegacyDisabledInsights
            ? item.title
            : base.title,
        subtitle: typeof item.subtitle === 'string' && !isLegacyDisabledInsights ? item.subtitle : base.subtitle,
        visible: isLegacyDisabledInsights
          ? true
          : typeof item.visible === 'boolean'
            ? item.visible
            : base.visible,
        order: typeof item.order === 'number' ? item.order : base.order,
        backgroundTone:
          item.backgroundTone === 'alt'
            ? 'alt'
            : item.backgroundTone === 'default'
              ? 'default'
              : base.backgroundTone || 'default',
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.order - b.order);
}

export function normalizeDesignSettings(raw?: Partial<DesignSettings>): DesignSettings {
  const isLegacyPalette =
    !raw ||
    (raw.accentLight === '#387A29' && raw.accentDark === '#569085') ||
    (raw.accentLight === '#1D4ED8' && raw.bgDarkPrimary === '#050811') ||
    (raw.accentLight === '#244B8F' && raw.bgDarkPrimary === '#0B1220');

  const source = isLegacyPalette ? DEFAULT_DESIGN : { ...DEFAULT_DESIGN, ...raw };

  return {
    ...DEFAULT_DESIGN,
    ...source,
    defaultTheme: source.defaultTheme === 'light' ? 'light' : 'dark',
    accentLight: sanitizeCssColor(source.accentLight, DEFAULT_DESIGN.accentLight),
    accentDark: sanitizeCssColor(source.accentDark, DEFAULT_DESIGN.accentDark),
    bgLightPrimary: sanitizeCssColor(source.bgLightPrimary, DEFAULT_DESIGN.bgLightPrimary),
    bgLightSecondary: sanitizeCssColor(source.bgLightSecondary, DEFAULT_DESIGN.bgLightSecondary),
    bgDarkPrimary: sanitizeCssColor(source.bgDarkPrimary, DEFAULT_DESIGN.bgDarkPrimary),
    bgDarkSecondary: sanitizeCssColor(source.bgDarkSecondary, DEFAULT_DESIGN.bgDarkSecondary),
    containerWidth:
      source.containerWidth === 'narrow' || source.containerWidth === 'wide'
        ? source.containerWidth
        : 'standard',
    sectionSpacing:
      source.sectionSpacing === 'compact' || source.sectionSpacing === 'spacious'
        ? source.sectionSpacing
        : 'standard',
    cardRadius:
      source.cardRadius === 'sharp' || source.cardRadius === 'soft' ? source.cardRadius : 'rounded',
    heroLayout: source.heroLayout === 'centered' ? 'centered' : 'split',
  };
}

export function normalizeCustomSections(raw?: CustomSection[]): CustomSection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => s && typeof s.id === 'string')
    .map((s, idx) => ({
      ...s,
      anchorId:
        slugifyPagePath(s.anchorId || s.name || s.title || `section-${idx + 1}`) ||
        `section-${idx + 1}`,
      name: s.name || s.title || `Custom Section ${idx + 1}`,
      kicker: s.kicker || '',
      title: s.title || 'New Section',
      subtitle: s.subtitle || '',
      visible: typeof s.visible === 'boolean' ? s.visible : true,
      order: typeof s.order === 'number' ? s.order : 110 + idx * 10,
      columns: ([1, 2, 3, 4].includes(Number(s.columns)) ? Number(s.columns) : 3) as
        | 1
        | 2
        | 3
        | 4,
      backgroundTone:
        s.backgroundTone === 'alt' ||
        s.backgroundTone === 'accent' ||
        s.backgroundTone === 'custom'
          ? s.backgroundTone
          : 'default',
      paddingSize:
        s.paddingSize === 'compact' || s.paddingSize === 'spacious'
          ? s.paddingSize
          : 'normal',
      blocks: Array.isArray(s.blocks) ? s.blocks : [],
    }));
}

export function normalizeCustomPages(raw?: CustomPage[]): CustomPage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p) => p && typeof p.id === 'string')
    .map((p, idx) => ({
      ...p,
      slug: slugifyPagePath(p.slug || p.title || `page-${idx + 1}`) || `page-${idx + 1}`,
      title: p.title || `New Page ${idx + 1}`,
      subtitle: p.subtitle || '',
      kicker: p.kicker || 'Page',
      metaDescription: p.metaDescription || '',
      published: typeof p.published === 'boolean' ? p.published : true,
      sections: normalizeCustomSections(p.sections),
    }));
}

function normalizeNavigation(rawNav?: Partial<NavigationConfig>, fullName?: string): NavigationConfig {
  const hasLegacyRemovedLinks =
    Array.isArray(rawNav?.items) &&
    (rawNav.items.some(
      (i) =>
        i.id === 'nav-certifications' ||
        i.href === '#certifications' ||
        i.href === '#competitions' ||
        i.href === '#education' ||
        i.href === '#journey' ||
        i.href === '#top'
    ) ||
      !rawNav.items.some((i) => i.href === '#interests') ||
      !rawNav.items.some((i) => i.href === '#blog'));

  const items =
    Array.isArray(rawNav?.items) && rawNav.items.length > 0 && !hasLegacyRemovedLinks
      ? rawNav.items
          .filter((i) => i.href !== '#certifications' && i.href !== '#competitions')
          .map((item, idx) => ({
            id: item.id || `nav_${idx}`,
            label: item.label || 'Link',
            href: item.href || '#',
            visible: typeof item.visible === 'boolean' ? item.visible : true,
            openInNewTab: Boolean(item.openInNewTab),
          }))
      : DEFAULT_NAVIGATION.items;

  return {
    brandLabel:
      typeof rawNav?.brandLabel === 'string' && rawNav.brandLabel.trim() && rawNav.brandLabel !== 'Ankur Mishra'
        ? rawNav.brandLabel
        : DEFAULT_NAVIGATION.brandLabel || fullName || 'ANKUR MISHRA',
    items,
    ctaLabel:
      typeof rawNav?.ctaLabel === 'string' && rawNav.ctaLabel.trim()
        ? rawNav.ctaLabel
        : DEFAULT_NAVIGATION.ctaLabel,
    ctaHref:
      typeof rawNav?.ctaHref === 'string' && rawNav.ctaHref.trim()
        ? rawNav.ctaHref
        : DEFAULT_NAVIGATION.ctaHref,
    ctaVisible:
      typeof rawNav?.ctaVisible === 'boolean' ? rawNav.ctaVisible : DEFAULT_NAVIGATION.ctaVisible,
  };
}

export function normalizePortfolioData(raw: Partial<PortfolioData>): PortfolioData {
  const rawServices = Array.isArray(raw.services) ? raw.services : [];
  const services = rawServices
    .filter((s) => !(s.title || '').toLowerCase().includes('digital marketing'))
    .map((srv) => ({
      ...srv,
      published: typeof srv.published === 'boolean' ? srv.published : false,
      price: srv.price ?? 'Custom Scope',
      deliverables: Array.isArray(srv.deliverables) ? srv.deliverables : [],
      ctaLabel: srv.ctaLabel || 'Book a Meeting',
    }));

  const builtInSections = mergeBuiltInSections(raw.builtInSections);
  const showServicesFlag =
    typeof raw.showServicesSection === 'boolean'
      ? raw.showServicesSection
      : builtInSections.find((s) => s.id === 'services')?.visible ?? false;

  const syncedBuiltIns = builtInSections.map((s) => {
    if (s.id === 'services') return { ...s, visible: showServicesFlag };
    if (s.id === 'competitions' || s.id === 'education') {
      return { ...s, visible: false };
    }
    return s;
  });

  const rawContact = (raw.contact || {}) as Partial<PortfolioData['contact']>;
  const legacyWps =
    typeof rawContact.resumeFileUrl === 'string' && rawContact.resumeFileUrl.includes('ap.wps.com');

  const rawProjects = Array.isArray(raw.projects) ? raw.projects : DEFAULT_PORTFOLIO.projects;
  const normalizedProjects = rawProjects.map((proj) => ({
    ...proj,
    status: proj.status || 'In Progress',
    technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
    problemStatement: proj.problemStatement || '',
    proposedSolution: proj.proposedSolution || '',
    myContribution: proj.myContribution || '',
    keyLearning: proj.keyLearning || '',
    galleryImages: Array.isArray(proj.galleryImages)
      ? proj.galleryImages.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
      : [],
    githubUrl: proj.githubUrl || '',
    demoUrl: proj.demoUrl || proj.link || '',
  }));

  const rawBlogPosts = Array.isArray(raw.blogPosts) ? raw.blogPosts : DEFAULT_PORTFOLIO.blogPosts;
  const normalizedBlogPosts = rawBlogPosts.map((post) => ({
    ...post,
    category: mapBlogCategory(post.category),
    featured: Boolean(post.featured),
  }));

  const rawPosts = Array.isArray(raw.posts) ? raw.posts : [];
  const normalizedPosts = rawPosts
    .filter((p) => p && typeof p.id === 'string')
    .map((post) => ({
      id: post.id,
      title: typeof post.title === 'string' ? post.title : '',
      content: typeof post.content === 'string' ? post.content : '',
      category: mapPostCategory(post.category),
      publishedAt:
        typeof post.publishedAt === 'string' && post.publishedAt.trim()
          ? post.publishedAt
          : new Date().toISOString().slice(0, 10),
      imageUrl: typeof post.imageUrl === 'string' ? post.imageUrl : '',
      imageAlt: typeof post.imageAlt === 'string' ? post.imageAlt : '',
      externalUrl: typeof post.externalUrl === 'string' ? post.externalUrl : '',
      externalLabel: typeof post.externalLabel === 'string' ? post.externalLabel : '',
      pinned: Boolean(post.pinned),
      published: typeof post.published === 'boolean' ? post.published : true,
    }));

  const rawHero = raw.heroContent;
  const hasLegacyCredentialsCard =
    Array.isArray(rawHero?.summaryCards) &&
    rawHero.summaryCards.some((c) => c.id === 'sum-credentials');

  return {
    ...DEFAULT_PORTFOLIO,
    ...raw,
    profile: {
      ...DEFAULT_PORTFOLIO.profile,
      ...(raw.profile || {}),
      highlights: Array.isArray(raw.profile?.highlights)
        ? raw.profile.highlights.filter(
            (h) => !h.toLowerCase().includes('case challenge') && !h.toLowerCase().includes('certified through harvard')
          )
        : DEFAULT_PORTFOLIO.profile.highlights,
    },
    about: {
      ...DEFAULT_PORTFOLIO.about,
      ...(raw.about || {}),
      vision:
        typeof raw.about?.vision === 'string' && raw.about.vision.trim()
          ? raw.about.vision
          : DEFAULT_PORTFOLIO.about.vision,
      mission:
        typeof raw.about?.mission === 'string' && raw.about.mission.trim()
          ? raw.about.mission
          : DEFAULT_PORTFOLIO.about.mission,
      philosophy:
        typeof raw.about?.philosophy === 'string' && raw.about.philosophy.trim()
          ? raw.about.philosophy
          : DEFAULT_PORTFOLIO.about.philosophy,
      values:
        Array.isArray(raw.about?.values) && raw.about.values.length > 0
          ? raw.about.values
          : DEFAULT_PORTFOLIO.about.values,
      paragraphs: Array.isArray(raw.about?.paragraphs)
        ? raw.about.paragraphs
        : DEFAULT_PORTFOLIO.about.paragraphs,
      strengths: Array.isArray(raw.about?.strengths)
        ? raw.about.strengths
        : DEFAULT_PORTFOLIO.about.strengths,
      expertiseAreas: Array.isArray(raw.about?.expertiseAreas)
        ? raw.about.expertiseAreas
        : DEFAULT_PORTFOLIO.about.expertiseAreas,
      pillars: Array.isArray(raw.about?.pillars)
        ? raw.about.pillars
        : DEFAULT_PORTFOLIO.about.pillars,
    },
    showServicesSection: showServicesFlag,
    servicesComingSoon:
      typeof raw.servicesComingSoon === 'boolean' ? raw.servicesComingSoon : true,
    services,
    internshipUpdate: {
      ...DEFAULT_INTERNSHIP_UPDATE,
      ...(raw.internshipUpdate || {}),
      comingSoon:
        typeof raw.internshipUpdate?.comingSoon === 'boolean'
          ? raw.internshipUpdate.comingSoon
          : DEFAULT_INTERNSHIP_UPDATE.comingSoon,
      highlights: Array.isArray(raw.internshipUpdate?.highlights)
        ? raw.internshipUpdate.highlights.filter((h): h is string => typeof h === 'string')
        : DEFAULT_INTERNSHIP_UPDATE.highlights,
    },
    education: Array.isArray(raw.education) ? raw.education : DEFAULT_PORTFOLIO.education,
    projects: normalizedProjects,
    competitions: [],
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    skills: Array.isArray(raw.skills) ? raw.skills : DEFAULT_PORTFOLIO.skills,
    leadership: Array.isArray(raw.leadership) ? raw.leadership : DEFAULT_PORTFOLIO.leadership,
    journey: Array.isArray(raw.journey) ? raw.journey : DEFAULT_PORTFOLIO.journey,
    posts: normalizedPosts,
    blogPosts: normalizedBlogPosts,
    testimonials: Array.isArray(raw.testimonials) ? raw.testimonials : [],
    contact: {
      ...DEFAULT_PORTFOLIO.contact,
      ...rawContact,
      cvFlipLinkUrl: rawContact.cvFlipLinkUrl || OFFICIAL_CV_FLIPLINK_URL,
      resumeFileUrl:
        !rawContact.resumeFileUrl || legacyWps
          ? '/api/resume/download'
          : rawContact.resumeFileUrl,
    },
    design: normalizeDesignSettings(raw.design),
    navigation: normalizeNavigation(raw.navigation, raw.profile?.fullName),
    heroContent: {
      ...DEFAULT_HERO_CONTENT,
      ...(rawHero || {}),
      summaryCards:
        Array.isArray(rawHero?.summaryCards) && !hasLegacyCredentialsCard
          ? rawHero.summaryCards
          : DEFAULT_HERO_CONTENT.summaryCards,
    },
    footerContent: {
      ...DEFAULT_FOOTER_CONTENT,
      ...(raw.footerContent || {}),
    },
    builtInSections: syncedBuiltIns,
    customSections: normalizeCustomSections(raw.customSections),
    customPages: normalizeCustomPages(raw.customPages),
    lastPublishedAt: typeof raw.lastPublishedAt === 'string' ? raw.lastPublishedAt : '',
  };
}

export function getThemeCssVariables(design?: DesignSettings): Record<string, string> {
  const d = normalizeDesignSettings(design);
  const widthMap = {
    narrow: '960px',
    standard: '1200px',
    wide: '1360px',
  };
  const spaceMap = {
    compact: '3rem',
    standard: '4.75rem',
    spacious: '6.5rem',
  };
  const radiusMap = {
    sharp: '0.5rem',
    rounded: '1rem',
    soft: '1.5rem',
  };

  return {
    '--font-display': `'${d.displayFont}', system-ui, sans-serif`,
    '--font-serif': `'Lora', Georgia, serif`,
    '--font-sans': `'${d.bodyFont}', system-ui, -apple-system, sans-serif`,
    '--cms-accent-light': d.accentLight,
    '--cms-accent-dark': d.accentDark,
    '--cms-bg-light-1': d.bgLightPrimary,
    '--cms-bg-light-2': d.bgLightSecondary,
    '--cms-bg-dark-1': d.bgDarkPrimary,
    '--cms-bg-dark-2': d.bgDarkSecondary,
    '--cms-container-max': widthMap[d.containerWidth],
    '--cms-section-py': spaceMap[d.sectionSpacing],
    '--cms-card-radius': radiusMap[d.cardRadius],
  };
}
