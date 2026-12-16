import { ArrowUpRight, BookOpen, Check, Copy, Search, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BlogCategory, BlogPostItem } from '../types/portfolio.ts';
import { RevealSection } from './RevealSection.tsx';

interface BlogSectionProps {
  posts: BlogPostItem[];
  kicker?: string;
  title?: string;
  subtitle?: string;
}

const BLOG_CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Entrepreneurship',
  'Business & Management',
  'Marketing',
  'Technology & Innovation',
  'Student Life',
  'Personal Learning',
];

export function BlogSection({
  posts,
  kicker = '09 — Ideas & Insights',
  title = 'Essays, Perspectives & Learning Notes',
  subtitle = 'Articles on entrepreneurship, business management, marketing, technology & innovation, student life, and personal learning.',
}: BlogSectionProps) {
  const [activeCat, setActiveCat] = useState<'All' | BlogCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<BlogPostItem | null>(null);
  const [articleProgress, setArticleProgress] = useState(0);
  const [copiedArticle, setCopiedArticle] = useState(false);

  const publishedPosts = (posts || []).filter((p) => p.published !== false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const articleId = params.get('article');
    if (articleId && !selectedPost) {
      const found = publishedPosts.find((p) => p.id === articleId);
      if (found) setSelectedPost(found);
    }
  }, [publishedPosts, selectedPost]);

  useEffect(() => {
    setArticleProgress(0);
    setCopiedArticle(false);
    if (!selectedPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseArticle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPost]);

  const handleOpenArticle = (post: BlogPostItem) => {
    setSelectedPost(post);
    const url = new URL(window.location.href);
    url.searchParams.set('article', post.id);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const handleCloseArticle = () => {
    setSelectedPost(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('article')) {
      url.searchParams.delete('article');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const filteredPosts = publishedPosts.filter((p) => {
    if (activeCat !== 'All' && p.category !== activeCat) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${p.title} ${p.category} ${p.excerpt} ${p.content}`.toLowerCase().includes(q);
  });

  const sortedPosts = [...filteredPosts].sort(
    (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
  );

  const presentCategories = BLOG_CATEGORIES.filter(
    (cat) => cat === 'All' || publishedPosts.some((p) => p.category === cat)
  );

  return (
    <section
      id="blog"
      className="cms-section-pad border-b border-[#E2DACB] dark:border-[#242833] cms-bg-primary scroll-mt-20"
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

          {publishedPosts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 pb-4 border-b border-[#E2DACB] dark:border-[#242833]">
              {presentCategories.length > 1 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {presentCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCat(cat)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeCat === cat
                          ? 'cms-accent-bg'
                          : 'border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] text-[#454A56] dark:text-[#B4BAC5] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#666B77] dark:text-[#969BA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles..."
                  aria-label="Search ideas and insights articles"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#666B77] dark:placeholder:text-[#787E8A] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                />
              </div>
            </div>
          )}

          {sortedPosts.length === 0 ? (
            <div className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass px-6 py-12 sm:px-12 text-center">
              <div className="max-w-2xl mx-auto flex flex-col items-center">
                <div className="w-11 h-11 rounded-xl border border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#C9A96E]/15 text-[#9A7B3E] dark:text-[#C9A96E] flex items-center justify-center mb-4">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="font-mono-tabular text-xs uppercase tracking-[0.18em] exec-gold-text mb-2">
                  Insights Editorial Journal
                </p>
                <h3 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-2">
                  {publishedPosts.length === 0
                    ? 'Original Articles & Leadership Reflections Coming Soon'
                    : 'No Published Articles Match Your Filter'}
                </h3>
                <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed mb-4">
                  {publishedPosts.length === 0
                    ? 'Long-form essays and structured business perspectives from Ankur Mishra’s BBA journey at IIM Udaipur will be published here as original articles are authored.'
                    : 'Try clearing your search query or selecting another category to read published essays.'}
                </p>
                {publishedPosts.length === 0 && (
                  <p className="text-xs font-mono-tabular text-[#666B77] dark:text-[#969BA6]">
                    Planned Focus Tracks: Marketing &amp; Brand Positioning · Human Resource Strategy · Entrepreneurship · Consulting Frameworks
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {sortedPosts.map((post) => (
                <article
                  key={post.id}
                  className="cms-card p-6 sm:p-7 border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-200 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B606E] dark:text-[#969BA6] mb-3">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-medium text-[#9A7B3E] dark:text-[#C9A96E]">
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{post.publishedAt}</span>
                        {post.readTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.readTime}</span>
                          </>
                        )}
                      </div>
                      {post.featured && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A7B3E] dark:text-[#C9A96E]">
                          <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-3 leading-snug">
                      <button
                        type="button"
                        onClick={() => handleOpenArticle(post)}
                        className="text-left hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </h3>
                    <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleOpenArticle(post)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A7B3E] dark:text-[#C9A96E] hover:underline cursor-pointer"
                    >
                      <span>Read Full Article</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </RevealSection>
      </div>

      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
          onClick={handleCloseArticle}
        >
          <article
            className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2DACB] dark:border-[#242833] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono-tabular text-[#9A7B3E] dark:text-[#C9A96E]">
                  {selectedPost.category} · {selectedPost.publishedAt}
                  {selectedPost.readTime ? ` · ${selectedPost.readTime}` : ''}
                </p>
                <h3
                  id="blog-modal-title"
                  className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5"
                >
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseArticle}
                aria-label="Close article"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#454A56] dark:text-[#B4BAC5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-[2px] w-full bg-[#E2DACB] dark:bg-[#242833]">
              <div
                className="h-full bg-[#9A7B3E] dark:bg-[#C9A96E] transition-[width] duration-75"
                style={{ width: `${articleProgress}%` }}
              />
            </div>

            <div
              onScroll={(e) => {
                const el = e.currentTarget;
                const max = el.scrollHeight - el.clientHeight;
                setArticleProgress(
                  max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100
                );
              }}
              className="p-6 overflow-y-auto space-y-4 text-sm sm:text-[15px] text-[#3B404C] dark:text-[#C8C3B8] leading-[1.8]"
            >
              {selectedPost.content.split('\n\n').map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="px-6 py-3 border-t border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-mono-tabular text-[#666B77] dark:text-[#969BA6]">
                {selectedPost.readTime || 'Article'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    `${window.location.origin}/?article=${encodeURIComponent(selectedPost.id)}#blog`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                >
                  <span>Share on LinkedIn</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/?article=${encodeURIComponent(selectedPost.id)}#blog`;
                    navigator.clipboard
                      ?.writeText(shareUrl)
                      .then(() => {
                        setCopiedArticle(true);
                        window.setTimeout(() => setCopiedArticle(false), 2000);
                      })
                      .catch(() => {});
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                >
                  {copiedArticle ? (
                    <Check className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedArticle ? 'Copied Article Link' : 'Copy Article Link'}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
