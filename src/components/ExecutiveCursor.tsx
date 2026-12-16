import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

export function ExecutiveCursor() {
  const prefersReducedMotion = useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;
    setEnabled(true);

    let rafId = 0;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = (e.target as HTMLElement | null)?.closest(
        'a, button, [role="tab"], [role="button"], input, textarea, select'
      );
      setHovered(Boolean(el));
    };

    const onLeave = () => {
      targetX = -120;
      targetY = -120;
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [prefersReducedMotion]);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className={`no-print pointer-events-none fixed top-0 left-0 z-[70] rounded-full border transition-[width,height,border-color,background-color,opacity] duration-150 ${
        hovered
          ? 'w-10 h-10 border-[#9A7B3E]/85 dark:border-[#C9A96E]/90 bg-[#C9A96E]/10'
          : 'w-7 h-7 border-[#9A7B3E]/50 dark:border-[#C9A96E]/55 bg-transparent'
      }`}
      style={{ willChange: 'transform' }}
    />
  );
}
