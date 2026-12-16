import { ArrowUpRight, Code2, ExternalLink, FolderKanban, Search, X } from 'lucide-react';
import { useState } from 'react';
import { PROJECT_CATEGORIES } from '../data/defaultPortfolio.ts';
import type { ProjectItem, ProjectStatus } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { RevealSection } from './RevealSection.tsx';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  linkedinUrl?: string;
  onOpenProject?: (projectId: string) => void;
  kicker?: string;
  title?: string;
  subtitle?: string;
}

const STATUS_FILTERS: ('All' | ProjectStatus)[] = [
  'All',
  'Completed',
  'In Progress',
  'Research',
  'Planning',
];

export function ProjectsSection({
  projects,
  linkedinUrl,
  onOpenProject,
  kicker = '04 — Selected Projects & Case Study Library',
  title = 'Case Studies, Branding & Academic Work',
  subtitle = 'Searchable portfolio showcase across Business Case Studies, Marketing & Branding, Entrepreneurship, Management, Consulting, and Academic Projects.',
}: ProjectsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | ProjectStatus>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const list = Array.isArray(projects) ? projects : [];
  const categories = Array.from(
    new Set(['All', ...PROJECT_CATEGORIES, ...list.map((p) => p.category).filter(Boolean)])
  );

  const visibleProjects = list.filter((p) => {
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    if (selectedStatus !== 'All' && (p.status || 'In Progress') !== selectedStatus) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      p.title,
      p.category,
      p.description,
      p.problemStatement,
      p.proposedSolution,
      p.myContribution,
      p.outcomes,
      ...(Array.isArray(p.technologies) ? p.technologies : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const safeLinkedIn = sanitizeUrl(linkedinUrl, '');
  const hasActiveFilter =
    selectedCategory !== 'All' || selectedStatus !== 'All' || searchQuery.trim().length > 0;

  const handleOpenDetail = (projectId: string) => {
    if (onOpenProject) {
      onOpenProject(projectId);
    } else {
      window.location.href = `/projects/${encodeURIComponent(projectId)}`;
    }
  };

  return (
    <section
      id="projects"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-alt scroll-mt-20"
    >
      <div className="cms-container mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              {kicker && (
                <p className="text-xs font-mono-tabular exec-gold-text mb-2">
                  {kicker}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] text-balance">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#5B606E] dark:text-[#969BA6] max-w-md">
                {subtitle}
              </p>
            )}
          </div>

          {/* Search Bar + Status Filter + Result Count */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#666B77] dark:text-[#969BA6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search case studies, frameworks, or topics..."
                aria-label="Search projects and business case studies"
                className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#787E8A] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear project search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#666B77] hover:text-[#0D0F14] dark:hover:text-[#FAF8F3] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {list.length > 0 && (
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as 'All' | ProjectStatus)}
                  aria-label="Filter projects by status"
                  className="px-3 py-2 text-xs rounded-xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                >
                  {STATUS_FILTERS.map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>
              )}
              <span className="font-mono-tabular text-xs text-[#666B77] dark:text-[#969BA6]">
                {visibleProjects.length} of {list.length} Case Studies
              </span>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-wrap items-center gap-2 mb-7 pb-4 border-b border-[#E2DACB] dark:border-[#242833]"
          >
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'cms-accent-bg'
                    : 'border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#454A56] dark:text-[#B4BAC5] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {visibleProjects.length === 0 ? (
            <div className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass px-6 py-12 sm:px-12 text-center">
              <div className="max-w-2xl mx-auto flex flex-col items-center">
                <div className="w-11 h-11 rounded-xl border border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#C9A96E]/15 text-[#9A7B3E] dark:text-[#C9A96E] flex items-center justify-center mb-4">
                  <FolderKanban className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="font-mono-tabular text-xs uppercase tracking-[0.18em] exec-gold-text mb-2">
                  {list.length === 0
                    ? 'Case Study & Project Library'
                    : 'No Matching Case Studies'}
                </p>
                <h3 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-2">
                  {list.length === 0
                    ? 'Verified Case Studies & Projects Will Appear Here'
                    : 'No Entries Match Your Search or Filter'}
                </h3>
                <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed mb-5">
                  {list.length === 0
                    ? 'Only authentic academic case studies, research briefs, and verified initiatives completed during the BBA program at IIM Udaipur are published here—complete with galleries, problem framing, contributions, and outcomes.'
                    : 'Adjust your search query or reset filters to browse all published works.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setSelectedStatus('All');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                  {safeLinkedIn && (
                    <a
                      href={safeLinkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline"
                    >
                      <span>Follow academic updates on LinkedIn</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProjects.map((proj, idx) => {
                const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
                const demoHref = sanitizeUrl(proj.demoUrl || proj.link, '');
                const githubHref = sanitizeUrl(proj.githubUrl, '');
                const statusLabel = proj.status || 'In Progress';
                const problemText = proj.problemStatement || proj.objectives;
                const solutionText = proj.proposedSolution || proj.solutions;
                const galleryCount = Array.isArray(proj.galleryImages) ? proj.galleryImages.length : 0;

                return (
                  <article
                    key={proj.id}
                    className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass overflow-hidden flex flex-col justify-between hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                  >
                    <div>
                      {proj.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(proj.id)}
                          className="block w-full aspect-[16/9] border-b border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] overflow-hidden cursor-pointer"
                        >
                          <img
                            src={sanitizeUrl(proj.imageUrl, '')}
                            alt={proj.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        </button>
                      )}

                      <div className="p-6 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                          <span className="font-mono-tabular exec-gold-text">
                            {String(idx + 1).padStart(2, '0')}
                            {proj.period ? ` · ${proj.period}` : ''}
                          </span>
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#9A7B3E] dark:text-[#C9A96E]">
                            {statusLabel}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#5B606E] dark:text-[#969BA6] mb-1.5">
                          {proj.category}
                          {proj.featured ? ' · Featured' : ''}
                          {galleryCount > 0 ? ` · ${galleryCount + (proj.imageUrl ? 1 : 0)} Images` : ''}
                        </p>
                        <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-3 leading-snug">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(proj.id)}
                            className="text-left hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer"
                          >
                            {proj.title}
                          </button>
                        </h3>

                        <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed mb-4">
                          {proj.description}
                        </p>

                        {techs.length > 0 && (
                          <div className="mb-4">
                            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#666B77] dark:text-[#969BA6] mb-1.5">
                              Skills &amp; Frameworks
                            </p>
                            <p className="text-xs text-[#3B404C] dark:text-[#C8C3B8] font-mono-tabular">
                              {techs.join(' · ')}
                            </p>
                          </div>
                        )}

                        {(problemText || solutionText) && (
                          <div className="space-y-2 pt-3 border-t border-[#E2DACB] dark:border-[#242833] text-xs">
                            {problemText && (
                              <div>
                                <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                                  Problem Statement:{' '}
                                </span>
                                <span className="text-[#5B606E] dark:text-[#969BA6]">
                                  {problemText}
                                </span>
                              </div>
                            )}
                            {solutionText && (
                              <div>
                                <span className="font-semibold text-[#0D0F14] dark:text-[#FAF8F3]">
                                  Proposed Solution:{' '}
                                </span>
                                <span className="text-[#5B606E] dark:text-[#969BA6]">
                                  {solutionText}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-6 sm:px-7 pb-6 pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DACB]/80 dark:border-[#242833] mt-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(proj.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer"
                      >
                        <span>Open Case Study</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <div className="flex items-center gap-3">
                        {githubHref && (
                          <a
                            href={githubHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#454A56] dark:text-[#B4BAC5] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                          >
                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Source</span>
                          </a>
                        )}
                        {demoHref && (
                          <a
                            href={demoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#454A56] dark:text-[#B4BAC5] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                          >
                            <span>Preview</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </RevealSection>
      </div>
    </section>
  );
}
