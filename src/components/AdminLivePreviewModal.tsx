import { Laptop, Moon, Save, Smartphone, Sun, Tablet, UploadCloud, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PortfolioData } from '../types/portfolio.ts';
import { PortfolioSiteView } from './PortfolioSiteView.tsx';

interface AdminLivePreviewModalProps {
  draft: PortfolioData;
  saving: boolean;
  onClose: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
}

export function AdminLivePreviewModal({
  draft,
  saving,
  onClose,
  onSaveDraft,
  onPublish,
}: AdminLivePreviewModalProps) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedPageSlug, setSelectedPageSlug] = useState<string>('home');
  const [previewDark, setPreviewDark] = useState<boolean>(
    draft.design?.defaultTheme !== 'light'
  );

  // Sync document <html> .dark class temporarily during preview so Tailwind dark:* matches accurately
  useEffect(() => {
    const root = document.documentElement;
    const hadDark = root.classList.contains('dark');
    if (previewDark) root.classList.add('dark');
    else root.classList.remove('dark');
    return () => {
      if (hadDark) root.classList.add('dark');
      else root.classList.remove('dark');
    };
  }, [previewDark]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const customPages = draft.customPages || [];
  const activeCustomPage =
    selectedPageSlug === 'home'
      ? null
      : customPages.find((p) => p.slug === selectedPageSlug) || null;

  const widthClass =
    viewport === 'mobile'
      ? 'w-[375px] max-w-full'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full'
        : 'w-full';

  const handlePreviewNavigate = (href: string) => {
    if (href === '/' || href === '#top') {
      setSelectedPageSlug('home');
      return;
    }
    if (href.startsWith('#')) {
      setSelectedPageSlug('home');
      return;
    }
    const clean = href.replace(/^\/+/, '');
    const match = customPages.find((p) => p.slug === clean);
    if (match) {
      setSelectedPageSlug(match.slug);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Website Preview"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-sm"
    >
      {/* Preview Toolbar */}
      <div className="h-16 px-4 sm:px-6 border-b border-slate-800 bg-[#080E1B] text-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#60A5FA]">
            Live Preview
          </span>
          <select
            value={selectedPageSlug}
            onChange={(e) => setSelectedPageSlug(e.target.value)}
            aria-label="Select page to preview"
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
          >
            <option value="home">Homepage (/)</option>
            {customPages.map((p) => (
              <option key={p.id} value={p.slug}>
                /{p.slug} — {p.title} {p.published ? '' : '(Draft)'}
              </option>
            ))}
          </select>
        </div>

        {/* Viewport & Theme Controls */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              title="Desktop preview"
              className={`px-2.5 py-1 text-xs rounded-md inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'desktop' ? 'bg-[#3B82F6] text-white font-semibold' : 'text-slate-300'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              title="Tablet preview (768px)"
              className={`px-2.5 py-1 text-xs rounded-md inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'tablet' ? 'bg-[#3B82F6] text-white font-semibold' : 'text-slate-300'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              title="Mobile preview (375px)"
              className={`px-2.5 py-1 text-xs rounded-md inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'mobile' ? 'bg-[#3B82F6] text-white font-semibold' : 'text-slate-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mobile</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreviewDark((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
          >
            {previewDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{previewDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        {/* Save / Publish / Close */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-[#3B82F6] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#2563EB] cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{saving ? 'Publishing...' : 'Publish Live'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live Preview"
            className="p-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Preview Frame */}
      <div className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center bg-slate-900/90">
        <div
          className={`${widthClass} min-h-full rounded-xl border border-slate-700 shadow-2xl overflow-y-auto overflow-x-hidden transition-all duration-200 bg-white dark:bg-[#050811]`}
        >
          <PortfolioSiteView
            portfolio={draft}
            totalVisitors={1}
            weeklyVisitors={1}
            weekLabel="Preview Mode"
            isDark={previewDark}
            onToggleTheme={() => setPreviewDark((prev) => !prev)}
            activeCustomPage={activeCustomPage}
            onNavigate={handlePreviewNavigate}
            previewMode={true}
          />
        </div>
      </div>
    </div>
  );
}
