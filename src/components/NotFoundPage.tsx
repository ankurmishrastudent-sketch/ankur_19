import { ArrowLeft, BookOpen, Compass, Mail, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/translations.ts';

interface NotFoundPageProps {
  ownerName?: string;
  onGoHome: () => void;
  onNavigate?: (href: string) => void;
}

export function NotFoundPage({
  ownerName = 'Ankur Mishra',
  onGoHome,
  onNavigate,
}: NotFoundPageProps) {
  const { t } = useLanguage();

  const jump = (href: string) => {
    if (onNavigate) onNavigate(href);
    else window.location.href = href;
  };

  return (
    <main className="min-h-screen bg-[#FAF8F3] dark:bg-[#07080A] text-[#0D0F14] dark:text-[#FAF8F3] flex items-center justify-center p-6">
      <div className="max-w-lg w-full text-center space-y-6 p-8 sm:p-10 rounded-2xl border border-[#E2DACB] dark:border-[#242833] bg-[#F1ECE2] dark:bg-[#111318] shadow-xl">
        <div className="w-12 h-12 rounded-xl border border-[#C9A96E]/50 bg-[#9A7B3E]/10 dark:bg-[#C9A96E]/15 text-[#9A7B3E] dark:text-[#C9A96E] flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>

        <div>
          <p className="font-mono-tabular text-xs uppercase tracking-[0.22em] text-[#9A7B3E] dark:text-[#C9A96E] mb-2">
            {t.notFound.kicker}
          </p>
          <p className="font-display text-5xl sm:text-6xl font-semibold tracking-tight text-[#9A7B3E] dark:text-[#C9A96E] mb-2">
            404
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium mb-3">{t.notFound.title}</h1>
          <p className="text-sm text-[#5B606E] dark:text-[#969BA6] leading-relaxed">
            {t.notFound.descriptionPrefix} ({ownerName})
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-lg cms-accent-bg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.notFound.returnBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => jump('#resume')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            <span>Resume &amp; FlipLink CV</span>
          </button>

          <button
            type="button"
            onClick={() => jump('#contact')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            <span>Contact</span>
          </button>

          <button
            type="button"
            onClick={() => jump('/policies')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#E2DACB] dark:border-[#242833] bg-[#FAF8F3] dark:bg-[#07080A] hover:border-[#9A7B3E] dark:hover:border-[#C9A96E] cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#C9A96E]" aria-hidden="true" />
            <span>Policies</span>
          </button>
        </div>
      </div>
    </main>
  );
}
