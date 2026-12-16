import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

export function PortfolioLoader({ fullName = 'Ankur Mishra' }: { fullName?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => !prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 640);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  const initials = (fullName || 'AM')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            opacity: 0,
            y: -14,
            transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] },
          }}
          className="no-print fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#07080A] text-[#FAF8F3] pointer-events-none select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-4 px-6 text-center"
          >
            <div className="relative w-16 h-16 rounded-2xl border border-[#C9A96E]/65 bg-[#111318] shadow-2xl shadow-black/60 flex items-center justify-center font-editorial text-2xl font-semibold text-[#C9A96E]">
              {initials}
            </div>
            <div>
              <p className="font-display text-xl font-medium tracking-[0.16em] uppercase text-[#FAF8F3]">
                {fullName}
              </p>
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.24em] text-[#C9A96E] mt-1">
                Think Beyond · Build With Purpose
              </p>
            </div>
            <div className="w-44 h-[2px] rounded-full bg-[#242833] overflow-hidden mt-1">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full bg-gradient-to-r from-[#9A7B3E] via-[#E5C98E] to-[#9A7B3E]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
