import { Palette, RotateCcw } from 'lucide-react';
import { DEFAULT_DESIGN } from '../data/defaultPortfolio.ts';
import type {
  BodyFontOption,
  DesignSettings,
  DisplayFontOption,
} from '../types/portfolio.ts';

interface AdminDesignStudioProps {
  design: DesignSettings;
  onChange: (next: DesignSettings) => void;
}

const DISPLAY_FONTS: DisplayFontOption[] = [
  'Marcellus',
  'Playfair Display',
  'Fraunces',
  'Cormorant Garamond',
  'Plus Jakarta Sans',
  'Outfit',
  'Bricolage Grotesque',
];

const BODY_FONTS: BodyFontOption[] = [
  'Manrope',
  'Plus Jakarta Sans',
  'DM Sans',
  'Public Sans',
  'Lora',
  'Source Serif 4',
];

const THEME_PRESETS: { name: string; patch: Partial<DesignSettings> }[] = [
  {
    name: 'Midnight Navy & Cobalt (Default)',
    patch: DEFAULT_DESIGN,
  },
  {
    name: 'Executive Slate Blue',
    patch: {
      displayFont: 'Plus Jakarta Sans',
      bodyFont: 'DM Sans',
      accentLight: '#1D4ED8',
      accentDark: '#60A5FA',
      bgLightPrimary: '#FFFFFF',
      bgLightSecondary: '#F4F7FB',
      bgDarkPrimary: '#060A15',
      bgDarkSecondary: '#0E172A',
    },
  },
  {
    name: 'Academic Monograph',
    patch: {
      displayFont: 'Playfair Display',
      bodyFont: 'Lora',
      accentLight: '#1E40AF',
      accentDark: '#93C5FD',
      bgLightPrimary: '#FAFBFD',
      bgLightSecondary: '#EEF2F8',
      bgDarkPrimary: '#070B14',
      bgDarkSecondary: '#0E1525',
    },
  },
  {
    name: 'Minimalist Slate',
    patch: {
      displayFont: 'Outfit',
      bodyFont: 'Public Sans',
      accentLight: '#0F172A',
      accentDark: '#E2E8F0',
      bgLightPrimary: '#FFFFFF',
      bgLightSecondary: '#F8FAFC',
      bgDarkPrimary: '#050505',
      bgDarkSecondary: '#0D0D0F',
    },
  },
];

export function AdminDesignStudio({ design, onChange }: AdminDesignStudioProps) {
  const d = { ...DEFAULT_DESIGN, ...design };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#1B2845] bg-slate-50 dark:bg-[#050811] text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]';
  const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <div>
            <h2 className="font-display text-lg">Design, Fonts, Colors &amp; Layout Studio</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize typography, palette, background tones, spacing, container width, and hero layout globally.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_DESIGN)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1B2845] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Default Design</span>
        </button>
      </div>

      {/* Curated Theme Presets */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-white dark:bg-[#0B1221]">
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-3">
          Quick 1-Click Theme Presets
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange({ ...d, ...preset.patch })}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#1B2845] bg-slate-50 dark:bg-[#050811] text-left hover:border-[#3B82F6] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="w-4 h-4 rounded-full border border-white/20"
                  style={{ backgroundColor: preset.patch.accentLight || '#1D4ED8' }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-white/20"
                  style={{ backgroundColor: preset.patch.bgDarkPrimary || '#050811' }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-slate-300"
                  style={{ backgroundColor: preset.patch.bgLightPrimary || '#FFFFFF' }}
                />
              </div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{preset.name}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {preset.patch.displayFont} + {preset.patch.bodyFont}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Typography & Theme Layout */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
          <h3 className="font-display text-base">Typography &amp; Layout Structure</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Display / Heading Font</label>
              <select
                value={d.displayFont}
                onChange={(e) => onChange({ ...d, displayFont: e.target.value as DisplayFontOption })}
                className={inputClass}
              >
                {DISPLAY_FONTS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Body Text Font</label>
              <select
                value={d.bodyFont}
                onChange={(e) => onChange({ ...d, bodyFont: e.target.value as BodyFontOption })}
                className={inputClass}
              >
                {BODY_FONTS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Default Visitor Theme</label>
              <select
                value={d.defaultTheme}
                onChange={(e) =>
                  onChange({ ...d, defaultTheme: e.target.value as DesignSettings['defaultTheme'] })
                }
                className={inputClass}
              >
                <option value="dark">Dark Mode (Default)</option>
                <option value="light">Light Mode</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Hero Layout Style</label>
              <select
                value={d.heroLayout}
                onChange={(e) =>
                  onChange({ ...d, heroLayout: e.target.value as DesignSettings['heroLayout'] })
                }
                className={inputClass}
              >
                <option value="split">Split 2-Column</option>
                <option value="centered">Centered Focus</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Container Width</label>
              <select
                value={d.containerWidth}
                onChange={(e) =>
                  onChange({
                    ...d,
                    containerWidth: e.target.value as DesignSettings['containerWidth'],
                  })
                }
                className={inputClass}
              >
                <option value="narrow">Focused (960px)</option>
                <option value="standard">Standard (1200px)</option>
                <option value="wide">Wide (1360px)</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Section Vertical Spacing</label>
              <select
                value={d.sectionSpacing}
                onChange={(e) =>
                  onChange({
                    ...d,
                    sectionSpacing: e.target.value as DesignSettings['sectionSpacing'],
                  })
                }
                className={inputClass}
              >
                <option value="compact">Compact</option>
                <option value="standard">Standard</option>
                <option value="spacious">Spacious</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Card Corner Radius</label>
              <select
                value={d.cardRadius}
                onChange={(e) =>
                  onChange({ ...d, cardRadius: e.target.value as DesignSettings['cardRadius'] })
                }
                className={inputClass}
              >
                <option value="sharp">Minimal Sharp (8px)</option>
                <option value="rounded">Standard Rounded (16px)</option>
                <option value="soft">Soft Editorial (24px)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Colors & Backgrounds */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1B212D] bg-white dark:bg-[#0B0E14] space-y-4">
          <h3 className="font-display text-base">Colors &amp; Background Canvas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                ['accentLight', 'Light Mode Accent Color'],
                ['accentDark', 'Dark Mode Accent Color'],
                ['bgLightPrimary', 'Light Primary Background'],
                ['bgLightSecondary', 'Light Alternate Background'],
                ['bgDarkPrimary', 'Dark Primary Background'],
                ['bgDarkSecondary', 'Dark Alternate Background'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={d[key]}
                    onChange={(e) => onChange({ ...d, [key]: e.target.value })}
                    className="w-10 h-9 rounded border border-slate-300 dark:border-[#232A38] bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={d[key]}
                    onChange={(e) => onChange({ ...d, [key]: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
