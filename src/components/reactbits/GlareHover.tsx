import { useCallback, useRef, type ReactNode } from 'react';
import {
  GSAP_EASE,
  getPrefersReducedMotion,
  gsap,
} from '../../animation/gsapConfig';
import { useFinePointerDesktop } from './Magnet';

interface GlareHoverProps {
  children: ReactNode;
  className?: string;
  tone?: 'cream' | 'dark';
  angleDeg?: number;
  duration?: number;
}

/**
 * Adapted React Bits GlareHover component powered by GSAP.
 * Sweeps a refined diagonal glass reflection across the card surface on hover/focus
 * using warm cream and baby-blue light without competing with child transforms.
 */
export function GlareHover({
  children,
  className = '',
  tone = 'cream',
  angleDeg = -28,
  duration = 0.72,
}: GlareHoverProps) {
  const finePointer = useFinePointerDesktop();
  const enabled = finePointer && !getPrefersReducedMotion();
  const glareRef = useRef<HTMLDivElement | null>(null);

  const triggerSweep = useCallback(() => {
    const glare = glareRef.current;
    if (!glare || !enabled) return;

    gsap.killTweensOf(glare);
    gsap.fromTo(
      glare,
      {
        xPercent: -135,
        opacity: 0,
      },
      {
        xPercent: 145,
        opacity: 1,
        duration,
        ease: GSAP_EASE.editorial,
        onComplete: () => {
          gsap.set(glare, { opacity: 0, xPercent: -135 });
        },
      }
    );
  }, [enabled, duration]);

  const glareGradient =
    tone === 'dark'
      ? `linear-gradient(${angleDeg}deg, transparent 18%, rgba(250,246,238,0.14) 46%, rgba(117,182,226,0.22) 53%, transparent 82%)`
      : `linear-gradient(${angleDeg}deg, transparent 18%, rgba(255,253,248,0.42) 45%, rgba(117,182,226,0.18) 54%, transparent 82%)`;

  return (
    <div
      data-glare-hover="true"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') triggerSweep();
      }}
      onFocusCapture={triggerSweep}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      {enabled && (
        <div
          ref={glareRef}
          aria-hidden="true"
          style={{
            backgroundImage: glareGradient,
            opacity: 0,
            transform: 'translate3d(-135%, 0, 0)',
          }}
          className="pointer-events-none absolute -inset-y-6 left-0 w-[62%] z-20 will-change-transform"
        />
      )}
    </div>
  );
}
