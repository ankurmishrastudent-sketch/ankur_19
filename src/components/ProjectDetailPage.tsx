import { ArrowLeft, Code2, Expand, ExternalLink, Layers, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectItem } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';

interface ProjectDetailPageProps {
  project: ProjectItem;
  ownerName?: string;
  onBack: () => void;
}

export function ProjectDetailPage({
  project,
  ownerName = 'Ankur Mishra',
  onBack,
}: ProjectDetailPageProps) {
  const galleryList = Array.from(
    new Set(
      [project.imageUrl, ...(Array.isArray(project.galleryImages) ? project.galleryImages : [])]
        .map((url) => sanitizeUrl(url || '', ''))
        .filter(Boolean)
    )
  );

  const [activeImage, setActiveImage] = useState<string>(galleryList[0] || '');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActiveImage(galleryList[0] || '');
    setLightboxOpen(false);
  }, [project.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const techs = Array.isArray(project.technologies) ? project.technologies : [];
  const demoHref = sanitizeUrl(project.demoUrl || project.link, '');
  const githubHref = sanitizeUrl(project.githubUrl, '');
  const problemText = project.problemStatement || project.objectives;
  const solutionText = project.proposedSolution || project.solutions;
  const contributionText = project.myContribution || project.challenges;
  const learningText = project.keyLearning || project.outcomes;

  return (
    <main className="cms-bg-primary">
      <section className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833]">
        <div className="cms-container mx-auto px-5 sm:px-8 max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Projects</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tabular text-[#5B606E] dark:text-[#969BA6]">
              <span>{project.category}</span>
              {project.status && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9A7B3E] dark:text-[#C9A96E]">{project.status}</span>
                </>
              )}
              {project.period && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{project.period}</span>
                </>
              )}
            </div>
          </div>

          <header className="mb-10">
            <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] exec-gold-text mb-3">
              Case Study · {ownerName}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#0D0F14] dark:text-[#FAF8F3] mb-5 leading-tight text-balance">
              {project.title}
            </h1>
            <p className="text-base sm:text-lg text-[#454A56] dark:text-[#B4BAC5] leading-relaxed max-w-3xl">
              {project.description}
            </p>

            {(githubHref || demoHref) && (
              <div className="flex flex-wrap items-center gap-3 mt-7">
                {demoHref && (
                  <a
                    href={demoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg hover:opacity-92 transition-opacity"
                  >
                    <span>Open Live Reference</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {githubHref && (
                  <a
                    href={githubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                    <span>View Source / Repository</span>
                  </a>
                )}
              </div>
            )}
          </header>

          {activeImage && (
            <div className="mb-12 space-y-3">
              <div className="relative rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] overflow-hidden">
                <img
                  src={activeImage}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[520px] object-cover"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open full-screen image preview"
                  className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3]/90 dark:bg-[#07080A]/90 text-[#0D0F14] dark:text-[#FAF8F3] backdrop-blur-md hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                >
                  <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Expand</span>
                </button>
              </div>

              {galleryList.length > 1 && (
                <div className="flex flex-wrap items-center gap-3">
                  {galleryList.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={`View gallery image ${idx + 1}`}
                      className={`w-24 h-16 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        activeImage === imgUrl
                          ? 'border-[#9A7B3E] dark:border-[#C9A96E] ring-2 ring-[#C9A96E]/40'
                          : 'border-[#E2DACB] dark:border-[#242833] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${project.title} gallery ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {problemText && (
              <div className="p-6 sm:p-7 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
                <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text mb-2.5">
                  Problem Statement
                </p>
                <p className="text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-relaxed whitespace-pre-line">
                  {problemText}
                </p>
              </div>
            )}

            {solutionText && (
              <div className="p-6 sm:p-7 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
                <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text mb-2.5">
                  Proposed Solution
                </p>
                <p className="text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-relaxed whitespace-pre-line">
                  {solutionText}
                </p>
              </div>
            )}

            {contributionText && (
              <div className="p-6 sm:p-7 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
                <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text mb-2.5">
                  My Contribution
                </p>
                <p className="text-sm text-[#3B404C] dark:text-[#C8C3B8] leading-relaxed whitespace-pre-line">
                  {contributionText}
                </p>
              </div>
            )}

            {learningText && (
              <div className="p-6 sm:p-7 rounded-2xl border border-[#C9A96E]/45 bg-[#FAF8F3] dark:bg-[#161922]">
                <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text mb-2.5">
                  Outcomes &amp; Key Learning
                </p>
                <p className="text-sm text-[#0D0F14] dark:text-[#FAF8F3] leading-relaxed whitespace-pre-line">
                  {learningText}
                </p>
              </div>
            )}
          </div>

          {techs.length > 0 && (
            <div className="p-6 sm:p-7 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318]">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
                <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] exec-gold-text">
                  Skills, Frameworks &amp; Tools Applied
                </p>
              </div>
              <p className="text-sm font-mono-tabular text-[#0D0F14] dark:text-[#FAF8F3]">
                {techs.join(' · ')}
              </p>
            </div>
          )}
        </div>
      </section>

      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded project gallery image"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close expanded image"
            className="fixed top-5 right-5 w-10 h-10 rounded-xl border border-[#242833] bg-[#111318] text-[#FAF8F3] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImage}
            alt={project.title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-xl border border-[#242833]"
          />
        </div>
      )}
    </main>
  );
}
