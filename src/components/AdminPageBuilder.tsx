import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FilePlus2,
  Layers,
  Navigation as NavIcon,
  Plus,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import {
  DEFAULT_BUILT_IN_SECTIONS,
  DEFAULT_FOOTER_CONTENT,
  DEFAULT_HERO_CONTENT,
  DEFAULT_NAVIGATION,
} from '../data/defaultPortfolio.ts';
import type {
  BuiltInSectionSetting,
  CustomBlock,
  CustomBlockType,
  CustomPage,
  CustomSection,
  NavMenuItem,
  PortfolioData,
} from '../types/portfolio.ts';
import { slugifyPagePath } from '../utils/safeUrl.ts';

interface AdminPageBuilderProps {
  mode: 'sections' | 'headings' | 'navigation';
  draft: PortfolioData;
  onUpdateDraft: (updater: (prev: PortfolioData) => PortfolioData) => void;
  onUploadMedia?: (file: File, key: string) => Promise<string | null>;
  uploadingKey?: string | null;
}

const BLOCK_TYPE_OPTIONS: { type: CustomBlockType; label: string }[] = [
  { type: 'text', label: 'Heading & Text' },
  { type: 'card', label: 'Content Card' },
  { type: 'image', label: 'Image Visual' },
  { type: 'button', label: 'Action Button' },
  { type: 'stat', label: 'Stat / KPI Tile' },
  { type: 'list', label: 'Bullet / Checklist' },
  { type: 'cta_banner', label: 'Call-to-Action Banner' },
  { type: 'spacer', label: 'Spacer Block' },
];

export function AdminPageBuilder({
  mode,
  draft,
  onUpdateDraft,
  onUploadMedia,
  uploadingKey,
}: AdminPageBuilderProps) {
  const [selectedPageTarget, setSelectedPageTarget] = useState<'home' | string>('home');
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#1B2845] bg-slate-50 dark:bg-[#050811] text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]';
  const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  const builtInSections: BuiltInSectionSetting[] = (
    Array.isArray(draft.builtInSections) && draft.builtInSections.length > 0
      ? draft.builtInSections
      : DEFAULT_BUILT_IN_SECTIONS
  ).filter(
    (s) =>
      s.id !== 'certifications' &&
      s.id !== 'competitions' &&
      s.id !== 'education' &&
      s.id !== 'services'
  );

  const customSections: CustomSection[] = Array.isArray(draft.customSections)
    ? draft.customSections
    : [];

  const customPages: CustomPage[] = Array.isArray(draft.customPages) ? draft.customPages : [];

  const createEmptyBlock = (type: CustomBlockType): CustomBlock => ({
    id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    colSpan: type === 'cta_banner' ? 3 : 1,
    kicker: type === 'text' || type === 'card' || type === 'cta_banner' ? 'Highlight' : '',
    heading:
      type === 'text'
        ? 'Section Subheading'
        : type === 'card'
          ? 'Card Title'
          : type === 'cta_banner'
            ? 'Ready to Collaborate?'
            : type === 'list'
              ? 'Key Takeaways'
              : '',
    body:
      type === 'text' || type === 'card' || type === 'cta_banner'
        ? 'Edit this paragraph or card copy directly from the Admin Dashboard.'
        : '',
    buttonLabel:
      type === 'button' || type === 'cta_banner'
        ? 'Get in Touch'
        : type === 'card'
          ? 'Learn More'
          : '',
    buttonHref: '#contact',
    buttonVariant: 'primary',
    statValue: type === 'stat' ? '100%' : '',
    statLabel: type === 'stat' ? 'Key Metric' : '',
    listItems: type === 'list' ? ['First bullet item', 'Second bullet item'] : [],
    align: 'left',
  });

  const addNewCustomSection = (target: 'home' | string) => {
    const newSec: CustomSection = {
      id: `csec_${Date.now()}`,
      anchorId: `custom-${Date.now().toString(36)}`,
      name: 'New Custom Section',
      kicker: 'Custom Section',
      title: 'New Section Heading',
      subtitle: 'Optional concise description or column summary.',
      visible: true,
      order:
        target === 'home'
          ? Math.max(
              110,
              ...builtInSections.map((s) => s.order),
              ...customSections.map((s) => s.order)
            ) + 10
          : 10,
      columns: 3,
      backgroundTone: 'default',
      paddingSize: 'normal',
      blocks: [
        createEmptyBlock('card'),
        createEmptyBlock('card'),
        createEmptyBlock('card'),
      ],
    };

    if (target === 'home') {
      onUpdateDraft((prev) => ({
        ...prev,
        customSections: [...(prev.customSections || []), newSec],
      }));
    } else {
      onUpdateDraft((prev) => ({
        ...prev,
        customPages: (prev.customPages || []).map((p) =>
          p.id === target ? { ...p, sections: [...p.sections, newSec] } : p
        ),
      }));
    }
    setExpandedSectionId(newSec.id);
  };

  const addNewPage = () => {
    const id = `page_${Date.now()}`;
    const idx = customPages.length + 1;
    const newPage: CustomPage = {
      id,
      slug: `page-${idx}`,
      title: `New Page ${idx}`,
      subtitle: 'Custom portfolio page built dynamically from the Owner Dashboard.',
      kicker: 'Portfolio Page',
      published: true,
      sections: [
        {
          id: `csec_${Date.now()}`,
          anchorId: 'overview',
          name: 'Overview Section',
          kicker: 'Overview',
          title: 'Page Content & Blocks',
          subtitle: 'Add unlimited columns, cards, images, and buttons below.',
          visible: true,
          order: 10,
          columns: 2,
          backgroundTone: 'alt',
          paddingSize: 'normal',
          blocks: [createEmptyBlock('text'), createEmptyBlock('card')],
        },
      ],
    };
    onUpdateDraft((prev) => ({
      ...prev,
      customPages: [...(prev.customPages || []), newPage],
    }));
    setSelectedPageTarget(id);
  };

  const renderSectionEditor = (
    section: CustomSection,
    index: number,
    totalCount: number,
    onMutateSection: (updater: (sec: CustomSection) => CustomSection) => void,
    onMoveSection: (dir: -1 | 1) => void,
    onDeleteSection: () => void
  ) => {
    const isExpanded = expandedSectionId === section.id;

    const handleBlockImageFile = async (blockId: string, e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !onUploadMedia) return;
      const url = await onUploadMedia(file, blockId);
      if (url) {
        onMutateSection((sec) => ({
          ...sec,
          blocks: sec.blocks.map((b) => (b.id === blockId ? { ...b, imageUrl: url } : b)),
        }));
      }
    };

    return (
      <div
        key={section.id}
        className="rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] overflow-hidden"
      >
        <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#07090D]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-tabular text-xs text-[#1D4ED8] dark:text-[#60A5FA]">#{index + 1}</span>
            <button
              type="button"
              onClick={() => setExpandedSectionId(isExpanded ? null : section.id)}
              className="text-left font-medium text-sm text-slate-900 dark:text-white hover:text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer truncate"
            >
              {section.title || section.name}
            </button>
            <span className="text-[11px] text-slate-500 font-mono-tabular">
              {section.columns} col · {section.blocks.length} blocks
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onMoveSection(-1)}
              disabled={index === 0}
              title="Move section up"
              className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMoveSection(1)}
              disabled={index === totalCount - 1}
              title="Move section down"
              className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-40 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMutateSection((s) => ({ ...s, visible: !s.visible }))}
              title={section.visible ? 'Hide section' : 'Show section'}
              className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] cursor-pointer"
            >
              {section.visible ? (
                <Eye className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setExpandedSectionId(isExpanded ? null : section.id)}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-[#232A38] cursor-pointer"
            >
              {isExpanded ? 'Done' : 'Edit Section & Blocks'}
            </button>
            <button
              type="button"
              onClick={onDeleteSection}
              title="Delete section"
              className="p-1.5 text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="p-5 border-t border-slate-200 dark:border-[#1B212D] space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className={labelClass}>Section Kicker</label>
                <input
                  type="text"
                  value={section.kicker}
                  onChange={(e) => onMutateSection((s) => ({ ...s, kicker: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Section Heading</label>
                <input
                  type="text"
                  value={section.title}
                  onChange={(e) =>
                    onMutateSection((s) => ({
                      ...s,
                      title: e.target.value,
                      name: e.target.value || s.name,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Anchor ID (#id)</label>
                <input
                  type="text"
                  value={section.anchorId}
                  onChange={(e) =>
                    onMutateSection((s) => ({
                      ...s,
                      anchorId: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-_]+/g, '-')
                        .replace(/^-+/, ''),
                    }))
                  }
                  onBlur={() =>
                    onMutateSection((s) => ({
                      ...s,
                      anchorId: slugifyPagePath(s.anchorId) || 'section',
                    }))
                  }
                  className={`${inputClass} font-mono-tabular`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Section Subtitle</label>
                <input
                  type="text"
                  value={section.subtitle}
                  onChange={(e) => onMutateSection((s) => ({ ...s, subtitle: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Columns Grid</label>
                <select
                  value={section.columns}
                  onChange={(e) =>
                    onMutateSection((s) => ({
                      ...s,
                      columns: Number(e.target.value) as 1 | 2 | 3 | 4,
                    }))
                  }
                  className={inputClass}
                >
                  <option value={1}>1 Column</option>
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Background &amp; Padding</label>
                <div className="flex gap-2">
                  <select
                    value={section.backgroundTone}
                    onChange={(e) =>
                      onMutateSection((s) => ({
                        ...s,
                        backgroundTone: e.target.value as CustomSection['backgroundTone'],
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="default">Default</option>
                    <option value="alt">Alternate</option>
                    <option value="accent">Accent Tint</option>
                    <option value="custom">Custom Color</option>
                  </select>
                  <select
                    value={section.paddingSize}
                    onChange={(e) =>
                      onMutateSection((s) => ({
                        ...s,
                        paddingSize: e.target.value as CustomSection['paddingSize'],
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="compact">Compact</option>
                    <option value="normal">Normal</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>
              </div>
            </div>

            {section.backgroundTone === 'custom' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#050811]">
                <div>
                  <label className={labelClass}>Custom Light Background Hex</label>
                  <input
                    type="color"
                    value={section.customBgLight || '#F4F7FB'}
                    onChange={(e) =>
                      onMutateSection((s) => ({ ...s, customBgLight: e.target.value }))
                    }
                    className="w-14 h-8 rounded cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelClass}>Custom Dark Background Hex</label>
                  <input
                    type="color"
                    value={section.customBgDark || '#050811'}
                    onChange={(e) =>
                      onMutateSection((s) => ({ ...s, customBgDark: e.target.value }))
                    }
                    className="w-14 h-8 rounded cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* Blocks inside Section */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-[#1B212D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Columns, Blocks &amp; Widgets ({section.blocks.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BLOCK_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() =>
                        onMutateSection((s) => ({
                          ...s,
                          blocks: [...s.blocks, createEmptyBlock(opt.type)],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#232A38] hover:border-[#3B82F6] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {section.blocks.map((blk, bIdx) => (
                <div
                  key={blk.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-[#232A38] bg-slate-50/70 dark:bg-[#07090D] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular uppercase text-[#1D4ED8] dark:text-[#60A5FA]">
                      {bIdx + 1}. {blk.type.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={blk.colSpan || 1}
                        onChange={(e) =>
                          onMutateSection((s) => ({
                            ...s,
                            blocks: s.blocks.map((x) =>
                              x.id === blk.id
                                ? { ...x, colSpan: Number(e.target.value) as 1 | 2 | 3 | 4 }
                                : x
                            ),
                          }))
                        }
                        className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-[#232A38] bg-white dark:bg-[#0B0E14]"
                      >
                        <option value={1}>1 Col Width</option>
                        <option value={2}>2 Cols Width</option>
                        <option value={3}>3 Cols Width</option>
                        <option value={4}>Full Row (4 Cols)</option>
                      </select>
                      <button
                        type="button"
                        disabled={bIdx === 0}
                        onClick={() =>
                          onMutateSection((s) => {
                            const arr = [...s.blocks];
                            [arr[bIdx - 1], arr[bIdx]] = [arr[bIdx], arr[bIdx - 1]];
                            return { ...s, blocks: arr };
                          })
                        }
                        className="p-1 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={bIdx === section.blocks.length - 1}
                        onClick={() =>
                          onMutateSection((s) => {
                            const arr = [...s.blocks];
                            [arr[bIdx], arr[bIdx + 1]] = [arr[bIdx + 1], arr[bIdx]];
                            return { ...s, blocks: arr };
                          })
                        }
                        className="p-1 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onMutateSection((s) => ({
                            ...s,
                            blocks: s.blocks.filter((x) => x.id !== blk.id),
                          }))
                        }
                        className="p-1 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {blk.type !== 'spacer' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {blk.type !== 'button' && (
                        <input
                          type="text"
                          value={blk.kicker || ''}
                          onChange={(e) =>
                            onMutateSection((s) => ({
                              ...s,
                              blocks: s.blocks.map((x) =>
                                x.id === blk.id ? { ...x, kicker: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Small kicker / label (optional)"
                          className={inputClass}
                        />
                      )}

                      {blk.type !== 'button' && blk.type !== 'stat' && (
                        <input
                          type="text"
                          value={blk.heading || ''}
                          onChange={(e) =>
                            onMutateSection((s) => ({
                              ...s,
                              blocks: s.blocks.map((x) =>
                                x.id === blk.id ? { ...x, heading: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Block Heading / Title"
                          className={inputClass}
                        />
                      )}

                      {blk.type === 'stat' && (
                        <>
                          <input
                            type="text"
                            value={blk.statValue || ''}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id ? { ...x, statValue: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Metric Value (e.g. 15+)"
                            className={inputClass}
                          />
                          <input
                            type="text"
                            value={blk.statLabel || ''}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id ? { ...x, statLabel: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Metric Label"
                            className={inputClass}
                          />
                        </>
                      )}

                      {(blk.type === 'card' || blk.type === 'image') && (
                        <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={blk.imageUrl || ''}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id ? { ...x, imageUrl: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Image URL or upload image →"
                            className={`${inputClass} flex-1`}
                          />
                          {onUploadMedia && (
                            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] bg-white dark:bg-[#0B0E14] cursor-pointer shrink-0">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploadingKey === blk.id ? 'Uploading...' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => handleBlockImageFile(blk.id, e)}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      )}

                      {(blk.type === 'text' ||
                        blk.type === 'card' ||
                        blk.type === 'image' ||
                        blk.type === 'stat' ||
                        blk.type === 'cta_banner') && (
                        <textarea
                          rows={2}
                          value={blk.body || ''}
                          onChange={(e) =>
                            onMutateSection((s) => ({
                              ...s,
                              blocks: s.blocks.map((x) =>
                                x.id === blk.id ? { ...x, body: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Paragraph / description / caption"
                          className={`${inputClass} sm:col-span-2`}
                        />
                      )}

                      {blk.type === 'list' && (
                        <textarea
                          rows={3}
                          value={(blk.listItems || []).join('\n')}
                          onChange={(e) =>
                            onMutateSection((s) => ({
                              ...s,
                              blocks: s.blocks.map((x) =>
                                x.id === blk.id
                                  ? { ...x, listItems: e.target.value.split('\n') }
                                  : x
                              ),
                            }))
                          }
                          placeholder="One list item per line"
                          className={`${inputClass} sm:col-span-2`}
                        />
                      )}

                      {(blk.type === 'button' ||
                        blk.type === 'cta_banner' ||
                        blk.type === 'card' ||
                        blk.type === 'text') && (
                        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={blk.buttonLabel || ''}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id ? { ...x, buttonLabel: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Button / Link Label (optional)"
                            className={inputClass}
                          />
                          <input
                            type="text"
                            value={blk.buttonHref || ''}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id ? { ...x, buttonHref: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Target (#contact, /page, https://...)"
                            className={inputClass}
                          />
                          <select
                            value={blk.buttonVariant || 'primary'}
                            onChange={(e) =>
                              onMutateSection((s) => ({
                                ...s,
                                blocks: s.blocks.map((x) =>
                                  x.id === blk.id
                                    ? {
                                        ...x,
                                        buttonVariant: e.target.value as CustomBlock['buttonVariant'],
                                      }
                                    : x
                                ),
                              }))
                            }
                            className={inputClass}
                          >
                            <option value="primary">Primary Button</option>
                            <option value="secondary">Secondary Button</option>
                            <option value="outline">Outline Button</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  /* -------------------- MODE 1: PAGES & SECTIONS BUILDER -------------------- */
  if (mode === 'sections') {
    const activeCustomPage =
      selectedPageTarget === 'home'
        ? null
        : customPages.find((p) => p.id === selectedPageTarget) || null;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <div>
              <h2 className="font-display text-lg">Pages, Sections &amp; Custom Blocks Builder</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create unlimited pages, add unlimited multi-column sections, reorder homepage layout, and toggle visibility.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addNewPage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#232A38] bg-white dark:bg-[#0B0E14] cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>+ Create New Page</span>
            </button>
            <button
              type="button"
              onClick={() => addNewCustomSection(selectedPageTarget)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Section</span>
            </button>
          </div>
        </div>

        {/* Page Selector Pills */}
        <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14]">
          <button
            type="button"
            onClick={() => setSelectedPageTarget('home')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              selectedPageTarget === 'home'
                ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Homepage (/)
          </button>
          {customPages.map((pg) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => setSelectedPageTarget(pg.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                selectedPageTarget === pg.id
                  ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              /{pg.slug} — {pg.title}
            </button>
          ))}
        </div>

        {selectedPageTarget === 'home' ? (
          <div className="space-y-8">
            {/* Built-in Sections Order & Visibility */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
              <h3 className="font-display text-base">Built-In Homepage Sections Order &amp; Visibility</h3>
              <div className="divide-y divide-slate-200 dark:divide-[#1B212D]">
                {builtInSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-tabular text-xs text-slate-400 w-8">
                        #{sec.order}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white">{sec.name}</span>
                      <span className="text-xs text-slate-500 truncate hidden sm:inline">
                        {sec.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          onUpdateDraft((p) => {
                            const current =
                              Array.isArray(p.builtInSections) && p.builtInSections.length > 0
                                ? p.builtInSections
                                : DEFAULT_BUILT_IN_SECTIONS;
                            if (idx <= 0 || idx >= current.length) return p;
                            const list = [...current];
                            const prevOrder = list[idx - 1].order;
                            list[idx - 1] = { ...list[idx - 1], order: list[idx].order };
                            list[idx] = { ...list[idx], order: prevOrder };
                            list.sort((a, b) => a.order - b.order);
                            return { ...p, builtInSections: list };
                          });
                        }}
                        className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === builtInSections.length - 1}
                        onClick={() => {
                          onUpdateDraft((p) => {
                            const current =
                              Array.isArray(p.builtInSections) && p.builtInSections.length > 0
                                ? p.builtInSections
                                : DEFAULT_BUILT_IN_SECTIONS;
                            if (idx < 0 || idx >= current.length - 1) return p;
                            const list = [...current];
                            const nextOrder = list[idx + 1].order;
                            list[idx + 1] = { ...list[idx + 1], order: list[idx].order };
                            list[idx] = { ...list[idx], order: nextOrder };
                            list.sort((a, b) => a.order - b.order);
                            return { ...p, builtInSections: list };
                          });
                        }}
                        className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextVisible = !sec.visible;
                          onUpdateDraft((p) => {
                            const current =
                              Array.isArray(p.builtInSections) && p.builtInSections.length > 0
                                ? p.builtInSections
                                : DEFAULT_BUILT_IN_SECTIONS;
                            return {
                              ...p,
                              showServicesSection:
                                sec.id === 'services' ? nextVisible : p.showServicesSection,
                              builtInSections: current.map((x) =>
                                x.id === sec.id ? { ...x, visible: nextVisible } : x
                              ),
                            };
                          });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg border cursor-pointer ${
                          sec.visible
                            ? 'border-blue-500/40 bg-blue-50/70 dark:bg-blue-500/15 text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'border-slate-200 dark:border-[#1B2845] text-slate-500'
                        }`}
                      >
                        {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{sec.visible ? 'Visible' : 'Hidden'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Sections on Homepage */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base">
                  Custom Homepage Sections ({customSections.length})
                </h3>
              </div>
              {customSections.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-[#242C3D] text-center text-xs text-slate-500">
                  No custom homepage sections yet. Click &ldquo;Add Custom Section&rdquo; above to add unlimited new columns, cards, images, stats, or callout rows.
                </div>
              ) : (
                customSections.map((sec, idx) =>
                  renderSectionEditor(
                    sec,
                    idx,
                    customSections.length,
                    (updater) =>
                      onUpdateDraft((p) => ({
                        ...p,
                        customSections: (p.customSections || []).map((x) =>
                          x.id === sec.id ? updater(x) : x
                        ),
                      })),
                    (dir) =>
                      onUpdateDraft((p) => {
                        const arr = [...(p.customSections || [])];
                        const swapIdx = idx + dir;
                        if (swapIdx < 0 || swapIdx >= arr.length) return p;
                        [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
                        return { ...p, customSections: arr };
                      }),
                    () =>
                      onUpdateDraft((p) => ({
                        ...p,
                        customSections: (p.customSections || []).filter((x) => x.id !== sec.id),
                      }))
                  )
                )
              )}
            </div>
          </div>
        ) : (
          activeCustomPage && (
            <div className="space-y-6">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base">Page Settings: /{activeCustomPage.slug}</h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateDraft((p) => {
                          const currentNav = p.navigation || DEFAULT_NAVIGATION;
                          const navItems = currentNav.items || [];
                          const page = (p.customPages || []).find(
                            (x) => x.id === activeCustomPage.id
                          );
                          const slug = slugifyPagePath(page?.slug || activeCustomPage.slug) || 'page';
                          const title = page?.title || activeCustomPage.title;
                          const href = `/${slug}`;
                          if (navItems.some((i) => i.href === href)) return p;
                          return {
                            ...p,
                            navigation: {
                              ...currentNav,
                              items: [
                                ...navItems,
                                {
                                  id: `nav_${Date.now()}`,
                                  label: title,
                                  href,
                                  visible: true,
                                },
                              ],
                            },
                          };
                        });
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#232A38] cursor-pointer"
                    >
                      + Add Page to Top Menu
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).filter(
                            (x) => x.id !== activeCustomPage.id
                          ),
                        }));
                        setSelectedPageTarget('home');
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg text-rose-500 border border-rose-500/30 cursor-pointer"
                    >
                      Delete Page
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Page Title</label>
                    <input
                      type="text"
                      value={activeCustomPage.title}
                      onChange={(e) =>
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).map((pg) =>
                            pg.id === activeCustomPage.id ? { ...pg, title: e.target.value } : pg
                          ),
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>URL Slug (/slug)</label>
                    <input
                      type="text"
                      value={activeCustomPage.slug}
                      onChange={(e) =>
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).map((pg) =>
                            pg.id === activeCustomPage.id
                              ? {
                                  ...pg,
                                  slug: e.target.value
                                    .toLowerCase()
                                    .replace(/[^a-z0-9-]+/g, '-')
                                    .replace(/^-+/, ''),
                                }
                              : pg
                          ),
                        }))
                      }
                      onBlur={() =>
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).map((pg) =>
                            pg.id === activeCustomPage.id
                              ? { ...pg, slug: slugifyPagePath(pg.slug) || 'page' }
                              : pg
                          ),
                        }))
                      }
                      className={`${inputClass} font-mono-tabular`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Status</label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium pt-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeCustomPage.published}
                        onChange={(e) =>
                          onUpdateDraft((p) => ({
                            ...p,
                            customPages: (p.customPages || []).map((pg) =>
                              pg.id === activeCustomPage.id
                                ? { ...pg, published: e.target.checked }
                                : pg
                            ),
                          }))
                        }
                      />
                      <span>{activeCustomPage.published ? 'Published Publicly' : 'Draft Only'}</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Page Kicker</label>
                    <input
                      type="text"
                      value={activeCustomPage.kicker || ''}
                      onChange={(e) =>
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).map((pg) =>
                            pg.id === activeCustomPage.id ? { ...pg, kicker: e.target.value } : pg
                          ),
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Page Subtitle / Intro</label>
                    <input
                      type="text"
                      value={activeCustomPage.subtitle}
                      onChange={(e) =>
                        onUpdateDraft((p) => ({
                          ...p,
                          customPages: (p.customPages || []).map((pg) =>
                            pg.id === activeCustomPage.id ? { ...pg, subtitle: e.target.value } : pg
                          ),
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {activeCustomPage.sections.map((sec, idx) =>
                  renderSectionEditor(
                    sec,
                    idx,
                    activeCustomPage.sections.length,
                    (updater) =>
                      onUpdateDraft((p) => ({
                        ...p,
                        customPages: (p.customPages || []).map((pg) =>
                          pg.id === activeCustomPage.id
                            ? {
                                ...pg,
                                sections: pg.sections.map((x) =>
                                  x.id === sec.id ? updater(x) : x
                                ),
                              }
                            : pg
                        ),
                      })),
                    (dir) =>
                      onUpdateDraft((p) => ({
                        ...p,
                        customPages: (p.customPages || []).map((pg) => {
                          if (pg.id !== activeCustomPage.id) return pg;
                          const arr = [...pg.sections];
                          const swapIdx = idx + dir;
                          if (swapIdx < 0 || swapIdx >= arr.length) return pg;
                          [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
                          return { ...pg, sections: arr };
                        }),
                      })),
                    () =>
                      onUpdateDraft((p) => ({
                        ...p,
                        customPages: (p.customPages || []).map((pg) =>
                          pg.id === activeCustomPage.id
                            ? {
                                ...pg,
                                sections: pg.sections.filter((x) => x.id !== sec.id),
                              }
                            : pg
                        ),
                      }))
                  )
                )}
              </div>
            </div>
          )
        )}
      </div>
    );
  }

  /* -------------------- MODE 2: EDIT ALL HEADINGS & COPY -------------------- */
  if (mode === 'headings') {
    const heroContent = { ...DEFAULT_HERO_CONTENT, ...(draft.heroContent || {}) };
    const footerContent = { ...DEFAULT_FOOTER_CONTENT, ...(draft.footerContent || {}) };

    const updateHero = (patch: Partial<typeof DEFAULT_HERO_CONTENT>) => {
      onUpdateDraft((p) => ({
        ...p,
        heroContent: {
          ...DEFAULT_HERO_CONTENT,
          ...(p.heroContent || {}),
          ...patch,
        },
      }));
    };

    const updateBuiltInSec = (
      secId: string,
      updater: (sec: BuiltInSectionSetting) => BuiltInSectionSetting,
      extra?: (p: PortfolioData) => Partial<PortfolioData>
    ) => {
      onUpdateDraft((p) => {
        const list =
          Array.isArray(p.builtInSections) && p.builtInSections.length > 0
            ? p.builtInSections
            : DEFAULT_BUILT_IN_SECTIONS;
        return {
          ...p,
          ...(extra ? extra(p) : {}),
          builtInSections: list.map((x) => (x.id === secId ? updater(x) : x)),
        };
      });
    };

    const updateFooter = (patch: Partial<typeof DEFAULT_FOOTER_CONTENT>) => {
      onUpdateDraft((p) => ({
        ...p,
        footerContent: {
          ...DEFAULT_FOOTER_CONTENT,
          ...(p.footerContent || {}),
          ...patch,
        },
      }));
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Type className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <div>
            <h2 className="font-display text-lg">Edit All Headings, Titles, Subtitles &amp; Buttons</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Modify every section name, kicker label, title, subtitle, hero button text, summary strip, and footer text.
            </p>
          </div>
        </div>

        {/* Hero Buttons & Labels */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
          <h3 className="font-display text-base">Hero Action Buttons &amp; Card Labels</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={labelClass}>Button 1 (CV)</label>
              <input
                type="text"
                value={heroContent.ctaViewCv}
                onChange={(e) => updateHero({ ctaViewCv: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Button 2 (Work)</label>
              <input
                type="text"
                value={heroContent.ctaExploreWork}
                onChange={(e) => updateHero({ ctaExploreWork: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Button 3 (Meeting)</label>
              <input
                type="text"
                value={heroContent.ctaBookMeeting}
                onChange={(e) => updateHero({ ctaBookMeeting: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Button 4 (Connect)</label>
              <input
                type="text"
                value={heroContent.ctaConnect}
                onChange={(e) => updateHero({ ctaConnect: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Availability Box Label</label>
              <input
                type="text"
                value={heroContent.availabilityHeading}
                onChange={(e) => updateHero({ availabilityHeading: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Identity Card Label</label>
              <input
                type="text"
                value={heroContent.dossierTitle}
                onChange={(e) => updateHero({ dossierTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Highlights List Heading</label>
              <input
                type="text"
                value={heroContent.highlightsHeading}
                onChange={(e) => updateHero({ highlightsHeading: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-[#1B212D]">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-3">
              4-Column Summary Strip Below Hero
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {heroContent.summaryCards.map((card, idx) => (
                <div
                  key={card.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-[#232A38] bg-slate-50 dark:bg-[#07090D] space-y-2"
                >
                  <input
                    type="text"
                    value={card.kicker}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateDraft((p) => {
                        const hc = { ...DEFAULT_HERO_CONTENT, ...(p.heroContent || {}) };
                        const next = [...hc.summaryCards];
                        next[idx] = { ...next[idx], kicker: val };
                        return { ...p, heroContent: { ...hc, summaryCards: next } };
                      });
                    }}
                    className={inputClass}
                    placeholder="Kicker"
                  />
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateDraft((p) => {
                        const hc = { ...DEFAULT_HERO_CONTENT, ...(p.heroContent || {}) };
                        const next = [...hc.summaryCards];
                        next[idx] = { ...next[idx], title: val };
                        return { ...p, heroContent: { ...hc, summaryCards: next } };
                      });
                    }}
                    className={inputClass}
                    placeholder="Title"
                  />
                  <input
                    type="text"
                    value={card.subtitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateDraft((p) => {
                        const hc = { ...DEFAULT_HERO_CONTENT, ...(p.heroContent || {}) };
                        const next = [...hc.summaryCards];
                        next[idx] = { ...next[idx], subtitle: val };
                        return { ...p, heroContent: { ...hc, summaryCards: next } };
                      });
                    }}
                    className={inputClass}
                    placeholder="Subtitle"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* All Built-In Section Headings */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
          <h3 className="font-display text-base">All Portfolio Section Headings &amp; Subtitles</h3>
          <div className="space-y-4">
            {builtInSections.map((sec) => (
              <div
                key={sec.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-[#232A38] bg-slate-50/70 dark:bg-[#07090D] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular uppercase text-[#1D4ED8] dark:text-[#60A5FA]">
                    {sec.id} section
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.visible}
                      onChange={(e) =>
                        updateBuiltInSec(
                          sec.id,
                          (x) => ({ ...x, visible: e.target.checked }),
                          (p) => ({
                            showServicesSection:
                              sec.id === 'services' ? e.target.checked : p.showServicesSection,
                          })
                        )
                      }
                    />
                    <span>{sec.visible ? 'Visible' : 'Hidden'}</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className={labelClass}>Section Name (Internal)</label>
                    <input
                      type="text"
                      value={sec.name}
                      onChange={(e) =>
                        updateBuiltInSec(sec.id, (x) => ({ ...x, name: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Kicker / Eyebrow</label>
                    <input
                      type="text"
                      value={sec.kicker}
                      onChange={(e) =>
                        updateBuiltInSec(sec.id, (x) => ({ ...x, kicker: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Main Section Heading</label>
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) =>
                        updateBuiltInSec(
                          sec.id,
                          (x) => ({ ...x, title: e.target.value }),
                          (p) =>
                            sec.id === 'about'
                              ? { about: { ...p.about, heading: e.target.value } }
                              : {}
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Section Subtitle / Description</label>
                  <input
                    type="text"
                    value={sec.subtitle}
                    onChange={(e) =>
                      updateBuiltInSec(sec.id, (x) => ({ ...x, subtitle: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Text */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
          <h3 className="font-display text-base">Footer Settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Copyright Text</label>
              <input
                type="text"
                value={footerContent.copyrightText}
                onChange={(e) => updateFooter({ copyrightText: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Admin Button Label</label>
              <input
                type="text"
                value={footerContent.adminSignInLabel}
                onChange={(e) => updateFooter({ adminSignInLabel: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={footerContent.showVisitorCount !== false}
              onChange={(e) => updateFooter({ showVisitorCount: e.target.checked })}
            />
            <span>Display Weekly Visitor Count in Footer</span>
          </label>
        </div>
      </div>
    );
  }

  /* -------------------- MODE 3: NAVIGATION MENU MANAGER -------------------- */
  const navigation = draft.navigation || DEFAULT_NAVIGATION;
  const navItems = navigation.items || [];

  const updateNavItems = (updater: (items: NavMenuItem[]) => NavMenuItem[]) => {
    onUpdateDraft((p) => {
      const currentNav = p.navigation || DEFAULT_NAVIGATION;
      return {
        ...p,
        navigation: {
          ...currentNav,
          items: updater(currentNav.items || []),
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <NavIcon className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <div>
            <h2 className="font-display text-lg">Navigation Bar &amp; Menu Manager</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add, edit, rename, reorder, hide, or delete menu links across header and footer navigation.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            updateNavItems((items) => [
              ...items,
              {
                id: `nav_${Date.now()}`,
                label: 'New Link',
                href: '#about',
                visible: true,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white dark:bg-[#3B82F6] dark:text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Menu Item</span>
        </button>
      </div>

      {/* Brand & Primary Header CTA */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
        <div>
          <label className={labelClass}>Navbar Brand Wordmark</label>
          <input
            type="text"
            value={navigation.brandLabel}
            onChange={(e) =>
              onUpdateDraft((p) => ({
                ...p,
                navigation: { ...(p.navigation || DEFAULT_NAVIGATION), brandLabel: e.target.value },
              }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Primary CTA Button Label</label>
          <input
            type="text"
            value={navigation.ctaLabel}
            onChange={(e) =>
              onUpdateDraft((p) => ({
                ...p,
                navigation: { ...(p.navigation || DEFAULT_NAVIGATION), ctaLabel: e.target.value },
              }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Primary CTA Target (#anchor or /slug)</label>
          <input
            type="text"
            value={navigation.ctaHref}
            onChange={(e) =>
              onUpdateDraft((p) => ({
                ...p,
                navigation: { ...(p.navigation || DEFAULT_NAVIGATION), ctaHref: e.target.value },
              }))
            }
            className={inputClass}
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium pb-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={navigation.ctaVisible !== false}
            onChange={(e) =>
              onUpdateDraft((p) => ({
                ...p,
                navigation: {
                  ...(p.navigation || DEFAULT_NAVIGATION),
                  ctaVisible: e.target.checked,
                },
              }))
            }
          />
          <span>Show CTA Button</span>
        </label>
      </div>

      {/* Menu Links */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-3">
        <h3 className="font-display text-base mb-2">Menu Links ({navItems.length})</h3>
        {navItems.map((item, idx) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-[#232A38] bg-slate-50/70 dark:bg-[#07090D] grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          >
            <div className="md:col-span-4">
              <input
                type="text"
                value={item.label}
                onChange={(e) =>
                  updateNavItems((items) =>
                    items.map((x) => (x.id === item.id ? { ...x, label: e.target.value } : x))
                  )
                }
                placeholder="Menu Label"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-4">
              <input
                type="text"
                value={item.href}
                onChange={(e) =>
                  updateNavItems((items) =>
                    items.map((x) => (x.id === item.id ? { ...x, href: e.target.value } : x))
                  )
                }
                placeholder="#section, /page-slug, or https://..."
                className={`${inputClass} font-mono-tabular`}
              />
            </div>
            <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(item.openInNewTab)}
                  onChange={(e) =>
                    updateNavItems((items) =>
                      items.map((x) =>
                        x.id === item.id ? { ...x, openInNewTab: e.target.checked } : x
                      )
                    )
                  }
                />
                <span>New Tab</span>
              </label>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  updateNavItems((items) => {
                    if (idx <= 0 || idx >= items.length) return items;
                    const arr = [...items];
                    [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                    return arr;
                  })
                }
                className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === navItems.length - 1}
                onClick={() =>
                  updateNavItems((items) => {
                    if (idx < 0 || idx >= items.length - 1) return items;
                    const arr = [...items];
                    [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                    return arr;
                  })
                }
                className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] disabled:opacity-35 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateNavItems((items) =>
                    items.map((x) => (x.id === item.id ? { ...x, visible: !x.visible } : x))
                  )
                }
                className="p-1.5 rounded border border-slate-200 dark:border-[#232A38] cursor-pointer"
              >
                {item.visible !== false ? (
                  <Eye className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => updateNavItems((items) => items.filter((x) => x.id !== item.id))}
                className="p-1.5 text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
