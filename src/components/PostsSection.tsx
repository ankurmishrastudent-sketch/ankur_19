import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  MessageSquareText,
  Pin,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { PostCategory, PostItem } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/safeUrl.ts';
import { RevealSection } from './RevealSection.tsx';

interface PostsSectionProps {
  posts: PostItem[];
  ownerName?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
}

const POST_CATEGORIES: ('All' | PostCategory)[] = [
  'All',
  'Update',
  'Thought',
  'Campus Life',
  'Announcement',
  'Business Insight',
  'LinkedIn Highlight',
  'Milestone',
];

function formatPostDate(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function PostsSection({
  posts,
  ownerName = 'Ankur Mishra',
  kicker = '10 — My Posts & Updates',
  title = 'Latest Posts, Thoughts & Milestones',
  subtitle = 'Direct updates, reflections, campus highlights, and announcements shared whenever a new post is published.',
}: PostsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | PostCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const publishedPosts = useMemo(
    () => (Array.isArray(posts) ? posts : []).filter((p) => p.published !== false),
    [posts]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get('post');
    if (postId && !selectedPost) {
      const found = publishedPosts.find((p) => p.id === postId);
      if (found) setSelectedPost(found);
    }
  }, [publishedPosts, selectedPost]);

  useEffect(() => {
    if (!selectedPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClosePost();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPost]);

  const handleOpenPost = (post: PostItem) => {
    setSelectedPost(post);
    const url = new URL(window.location.href);
    url.searchParams.set('post', post.id);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const handleClosePost = () => {
    setSelectedPost(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('post')) {
      url.searchParams.delete('post');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const handleCopyPostLink = (postId: string) => {
    const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(postId)}#posts`;
    navigator.clipboard
      ?.writeText(shareUrl)
      .then(() => {
        setCopiedId(postId);
        window.setTimeout(() => setCopiedId((prev) => (prev === postId ? null : prev)), 2000);
      })
      .catch(() => {});
  };

  const presentCategories = POST_CATEGORIES.filter(
    (cat) => cat === 'All' || publishedPosts.some((p) => p.category === cat)
  );

  const sortedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPosts
      .filter((p) => {
        if (activeCategory !== 'All' && p.category !== activeCategory) return false;
        if (!q) return true;
        return `${p.title || ''} ${p.category} ${p.content} ${p.publishedAt}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        if (pinDiff !== 0) return pinDiff;
        return (b.publishedAt || '').localeCompare(a.publishedAt || '');
      });
  }, [publishedPosts, activeCategory, searchQuery]);

  const gridClass =
    sortedPosts.length === 1
      ? 'grid grid-cols-1 max-w-3xl'
      : sortedPosts.length === 2
        ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

  return (
    <section
      id="posts"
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

          {publishedPosts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 pb-4 border-b border-[#E2DACB] dark:border-[#242833]">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter posts by category">
                {presentCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat
                        ? 'cms-accent-bg'
                        : 'border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#454A56] dark:text-[#B4BAC5] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#666B77] dark:text-[#969BA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search posts..."
                  aria-label="Search posts"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] placeholder:text-[#666B77] dark:placeholder:text-[#787E8A] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                />
              </div>
            </div>
          )}

          {sortedPosts.length === 0 ? (
            <div className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass px-6 py-12 sm:px-12 text-center">
              <div className="max-w-2xl mx-auto flex flex-col items-center">
                <div className="w-11 h-11 rounded-xl border border-[#C9A96E]/55 bg-[#9A7B3E]/10 dark:bg-[#C9A96E]/15 text-[#9A7B3E] dark:text-[#C9A96E] flex items-center justify-center mb-4">
                  <MessageSquareText className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="font-mono-tabular text-xs uppercase tracking-[0.18em] exec-gold-text mb-2">
                  Owner Post Stream
                </p>
                <h3 className="font-display text-2xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mb-2">
                  {publishedPosts.length === 0
                    ? 'No Posts Published Yet'
                    : 'No Posts Match Your Filter'}
                </h3>
                <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed mb-4">
                  {publishedPosts.length === 0
                    ? `Whenever ${ownerName} shares a campus update, business reflection, milestone announcement, or photo note, it will appear right here.`
                    : 'Try clearing your search or switching back to all post categories.'}
                </p>
                {publishedPosts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] text-[#0D0F14] dark:text-[#FAF8F3] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className={gridClass}>
              {sortedPosts.map((post) => {
                const safeImg = sanitizeUrl(post.imageUrl || '', '');
                const showImage = Boolean(safeImg) && !brokenImages[post.id];
                const safeExtUrl = sanitizeUrl(post.externalUrl || '', '');
                const formattedDate = formatPostDate(post.publishedAt);
                const isLongText = (post.content || '').length > 260;

                return (
                  <article
                    key={post.id}
                    className="cms-card border border-[#E2DACB] dark:border-[#242833] exec-glass hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] transition-colors duration-200 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {showImage && (
                        <button
                          type="button"
                          onClick={() => handleOpenPost(post)}
                          aria-label={post.title ? `Open post: ${post.title}` : 'Open post image'}
                          className="block w-full aspect-[16/10] overflow-hidden border-b border-[#E2DACB] dark:border-[#242833] bg-[#111318] cursor-pointer"
                        >
                          <img
                            src={safeImg}
                            alt={post.imageAlt || post.title || `${ownerName} post visual`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [post.id]: true }))
                            }
                            className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                          />
                        </button>
                      )}

                      <div className="p-6 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B606E] dark:text-[#969BA6]">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-medium exec-gold-text">{post.category}</span>
                            {formattedDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{formattedDate}</span>
                              </>
                            )}
                          </div>
                          {post.pinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium exec-gold-text">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              <span>Pinned</span>
                            </span>
                          )}
                        </div>

                        {post.title && (
                          <h3 className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] leading-snug text-balance">
                            <button
                              type="button"
                              onClick={() => handleOpenPost(post)}
                              className="text-left hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] transition-colors cursor-pointer"
                            >
                              {post.title}
                            </button>
                          </h3>
                        )}

                        <p className="text-sm text-[#454A56] dark:text-[#B4BAC5] leading-relaxed whitespace-pre-line line-clamp-5">
                          {post.content}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 py-3.5 border-t border-[#E2DACB] dark:border-[#242833] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleOpenPost(post)}
                        className="inline-flex items-center gap-1 font-semibold exec-gold-text hover:underline cursor-pointer"
                      >
                        <span>{isLongText || showImage ? 'Open Post' : 'Read Post'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <div className="flex items-center gap-3">
                        {safeExtUrl && (
                          <a
                            href={safeExtUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#454A56] dark:text-[#B4BAC5] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E]"
                          >
                            <span>{post.externalLabel || 'Source'}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyPostLink(post.id)}
                          aria-label="Copy link to post"
                          className="inline-flex items-center gap-1 font-medium text-[#5B606E] dark:text-[#969BA6] hover:text-[#9A7B3E] dark:hover:text-[#C9A96E] cursor-pointer"
                        >
                          {copiedId === post.id ? (
                            <Check className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{copiedId === post.id ? 'Copied' : 'Share'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </RevealSection>
      </div>

      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
          onClick={handleClosePost}
        >
          <article
            className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#111318] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2DACB] dark:border-[#242833] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono-tabular exec-gold-text">
                  {selectedPost.category} · {formatPostDate(selectedPost.publishedAt)}
                </p>
                <h3
                  id="post-modal-title"
                  className="font-display text-xl font-medium text-[#0D0F14] dark:text-[#FAF8F3] mt-0.5"
                >
                  {selectedPost.title || `Post by ${ownerName}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClosePost}
                aria-label="Close post"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#454A56] dark:text-[#B4BAC5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {selectedPost.imageUrl &&
                sanitizeUrl(selectedPost.imageUrl, '') &&
                !brokenImages[selectedPost.id] && (
                  <div className="rounded-xl overflow-hidden border border-[#E2DACB] dark:border-[#242833] bg-[#111318]">
                    <img
                      src={sanitizeUrl(selectedPost.imageUrl, '')}
                      alt={
                        selectedPost.imageAlt ||
                        selectedPost.title ||
                        `${ownerName} post visual`
                      }
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[380px] object-contain mx-auto"
                    />
                  </div>
                )}

              <div className="text-sm sm:text-[15px] text-[#3B404C] dark:text-[#C8C3B8] leading-[1.85] whitespace-pre-line">
                {selectedPost.content}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#07080A] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#666B77] dark:text-[#969BA6]">
                <Bookmark className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                <span>Posted by {ownerName}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedPost.externalUrl && sanitizeUrl(selectedPost.externalUrl, '') && (
                  <a
                    href={sanitizeUrl(selectedPost.externalUrl, '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E]"
                  >
                    <span>{selectedPost.externalLabel || 'Open Original Post'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyPostLink(selectedPost.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] text-[#3B404C] dark:text-[#C8C3B8] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
                >
                  {copiedId === selectedPost.id ? (
                    <Check className="w-3.5 h-3.5 exec-gold-text" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === selectedPost.id ? 'Copied Link' : 'Copy Post Link'}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
