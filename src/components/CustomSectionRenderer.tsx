import { ArrowUpRight, Check, ExternalLink } from 'lucide-react';
import type { CustomBlock, CustomSection } from '../types/portfolio.ts';
import { sanitizeCssColor, sanitizeUrl } from '../utils/safeUrl.ts';

interface CustomSectionRendererProps {
  section: CustomSection;
  isDark: boolean;
  onNavigateHref?: (href: string) => void;
}

const GRID_COL_MAP: Record<1 | 2 | 3 | 4, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

function getColSpanClass(colSpan: number | undefined, maxCols: number): string {
  const span = Math.min(Math.max(1, colSpan || 1), maxCols);
  if (span === 4) return 'col-span-1 sm:col-span-2 lg:col-span-4';
  if (span === 3) return 'col-span-1 md:col-span-2 lg:col-span-3';
  if (span === 2) return 'col-span-1 md:col-span-2';
  return 'col-span-1';
}

export function CustomSectionRenderer({
  section,
  isDark,
  onNavigateHref,
}: CustomSectionRendererProps) {
  if (!section.visible) return null;

  const padClass =
    section.paddingSize === 'compact'
      ? 'py-10 sm:py-14'
      : section.paddingSize === 'spacious'
        ? 'py-20 sm:py-28'
        : 'cms-section-pad';

  let bgClass = 'cms-bg-primary';
  let customStyle: Record<string, string> | undefined;

  if (section.backgroundTone === 'alt') {
    bgClass = 'cms-bg-alt';
  } else if (section.backgroundTone === 'accent') {
    bgClass = 'bg-blue-50/70 dark:bg-[#0D182D]';
  } else if (section.backgroundTone === 'custom') {
    const bgHex = isDark
      ? sanitizeCssColor(section.customBgDark, '#050811')
      : sanitizeCssColor(section.customBgLight, '#F4F7FB');
    bgClass = '';
    customStyle = { backgroundColor: bgHex };
  }

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    openInNewTab?: boolean
  ) => {
    if (!openInNewTab && href.startsWith('/') && onNavigateHref) {
      e.preventDefault();
      onNavigateHref(href);
    }
  };

  const renderBlock = (block: CustomBlock) => {
    const spanClass = getColSpanClass(block.colSpan, section.columns);
    const alignClass = block.align === 'center' ? 'text-center items-center' : 'text-left items-start';

    if (block.type === 'spacer') {
      return <div key={block.id} className={`${spanClass} h-6 sm:h-10`} aria-hidden="true" />;
    }

    if (block.type === 'text') {
      return (
        <div key={block.id} className={`${spanClass} flex flex-col ${alignClass} space-y-3`}>
          {block.kicker && (
            <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
              {block.kicker}
            </p>
          )}
          {block.heading && (
            <h3 className="font-display text-xl sm:text-2xl font-normal text-[#0B1221] dark:text-white leading-snug">
              {block.heading}
            </h3>
          )}
          {block.body && (
            <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {block.body}
            </div>
          )}
          {block.buttonLabel && block.buttonHref && (
            <a
              href={sanitizeUrl(block.buttonHref)}
              target={block.openInNewTab ? '_blank' : undefined}
              rel={block.openInNewTab ? 'noopener noreferrer' : undefined}
              onClick={(e) => handleLinkClick(e, sanitizeUrl(block.buttonHref), block.openInNewTab)}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
            >
              <span>{block.buttonLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      );
    }

    if (block.type === 'card') {
      const href = block.buttonHref ? sanitizeUrl(block.buttonHref) : '';
      return (
        <article
          key={block.id}
          className={`${spanClass} cms-card border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] overflow-hidden flex flex-col justify-between`}
        >
          <div>
            {block.imageUrl && (
              <div className="aspect-[16/9] border-b border-slate-200 dark:border-[#1B2845] bg-slate-100 dark:bg-[#050811] overflow-hidden">
                <img
                  src={sanitizeUrl(block.imageUrl, '')}
                  alt={block.imageAlt || block.heading || 'Section card image'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6">
              {block.kicker && (
                <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mb-1.5">
                  {block.kicker}
                </p>
              )}
              {block.heading && (
                <h3 className="font-display text-lg sm:text-xl font-normal text-[#0B1221] dark:text-white mb-2 leading-snug">
                  {block.heading}
                </h3>
              )}
              {block.body && (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                  {block.body}
                </p>
              )}
            </div>
          </div>

          {block.buttonLabel && href && (
            <div className="px-6 pb-5 pt-1">
              <a
                href={href}
                target={block.openInNewTab ? '_blank' : undefined}
                rel={block.openInNewTab ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, href, block.openInNewTab)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                <span>{block.buttonLabel}</span>
                {block.openInNewTab ? (
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </a>
            </div>
          )}
        </article>
      );
    }

    if (block.type === 'image') {
      const imgSrc = sanitizeUrl(block.imageUrl, '');
      return (
        <figure
          key={block.id}
          className={`${spanClass} cms-card overflow-hidden border border-slate-200 dark:border-[#1B2845] bg-[#F4F7FB] dark:bg-[#080E1B]`}
        >
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={block.imageAlt || block.heading || 'Custom visual'}
              referrerPolicy="no-referrer"
              className="w-full max-h-[460px] object-cover"
            />
          ) : (
            <div className="py-16 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No image attached yet — upload an image inside Admin Dashboard.
            </div>
          )}
          {(block.heading || block.body) && (
            <figcaption className="p-4 sm:p-5 border-t border-slate-200 dark:border-[#1B2845]">
              {block.heading && (
                <p className="font-display text-base text-[#0B1221] dark:text-white">
                  {block.heading}
                </p>
              )}
              {block.body && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{block.body}</p>
              )}
            </figcaption>
          )}
        </figure>
      );
    }

    if (block.type === 'stat') {
      return (
        <div
          key={block.id}
          className={`${spanClass} cms-card p-5 sm:p-6 border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221]`}
        >
          {block.kicker && (
            <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
              {block.kicker}
            </p>
          )}
          <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#0B1221] dark:text-white">
            {block.statValue || '—'}
          </p>
          {block.statLabel && (
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1">
              {block.statLabel}
            </p>
          )}
          {block.body && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{block.body}</p>
          )}
        </div>
      );
    }

    if (block.type === 'list') {
      const items = Array.isArray(block.listItems) ? block.listItems.filter(Boolean) : [];
      return (
        <div
          key={block.id}
          className={`${spanClass} cms-card p-6 border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221] space-y-3`}
        >
          {block.kicker && (
            <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
              {block.kicker}
            </p>
          )}
          {block.heading && (
            <h3 className="font-display text-lg text-[#0B1221] dark:text-white">
              {block.heading}
            </h3>
          )}
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    }

    if (block.type === 'button') {
      const href = sanitizeUrl(block.buttonHref, '#contact');
      const variant = block.buttonVariant || 'primary';
      const btnCls =
        variant === 'primary'
          ? 'cms-accent-bg hover:opacity-90'
          : variant === 'secondary'
            ? 'border border-[#1D4ED8]/45 dark:border-[#60A5FA]/45 text-[#1D4ED8] dark:text-[#60A5FA] bg-white dark:bg-[#0B1221]'
            : 'border border-slate-200 dark:border-[#1B2845] text-slate-700 dark:text-slate-200 hover:border-[#3B82F6]';

      return (
        <div key={block.id} className={`${spanClass} flex items-center`}>
          <a
            href={href}
            target={block.openInNewTab ? '_blank' : undefined}
            rel={block.openInNewTab ? 'noopener noreferrer' : undefined}
            onClick={(e) => handleLinkClick(e, href, block.openInNewTab)}
            className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-full transition-colors whitespace-nowrap ${btnCls}`}
          >
            <span>{block.buttonLabel || 'Learn More'}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      );
    }

    if (block.type === 'cta_banner') {
      const href = sanitizeUrl(block.buttonHref, '#book-meeting');
      return (
        <div
          key={block.id}
          className={`${spanClass} cms-card p-6 sm:p-8 border border-blue-200 dark:border-[#1E335C] bg-blue-50/70 dark:bg-[#0E182D] flex flex-col sm:flex-row sm:items-center justify-between gap-6`}
        >
          <div className="space-y-1.5 max-w-2xl">
            {block.kicker && (
              <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
                {block.kicker}
              </p>
            )}
            {block.heading && (
              <h3 className="font-display text-xl sm:text-2xl font-normal text-[#0B1221] dark:text-white">
                {block.heading}
              </h3>
            )}
            {block.body && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {block.body}
              </p>
            )}
          </div>
          {block.buttonLabel && (
            <a
              href={href}
              target={block.openInNewTab ? '_blank' : undefined}
              rel={block.openInNewTab ? 'noopener noreferrer' : undefined}
              onClick={(e) => handleLinkClick(e, href, block.openInNewTab)}
              className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-semibold rounded-full cms-accent-bg whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>{block.buttonLabel}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <section
      id={section.anchorId}
      style={customStyle}
      className={`${padClass} border-b border-slate-200 dark:border-[#16213B] ${bgClass}`}
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        {(section.kicker || section.title || section.subtitle) && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              {section.kicker && (
                <p className="text-xs font-mono-tabular text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
                  {section.kicker}
                </p>
              )}
              {section.title && (
                <h2 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-[#0B1221] dark:text-white text-balance">
                  {section.title}
                </h2>
              )}
            </div>
            {section.subtitle && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md">
                {section.subtitle}
              </p>
            )}
          </div>
        )}

        <div className={`grid ${GRID_COL_MAP[section.columns]} gap-6`}>
          {section.blocks.map(renderBlock)}
        </div>
      </div>
    </section>
  );
}
