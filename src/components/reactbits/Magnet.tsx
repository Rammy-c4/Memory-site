import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  GSAP_EASE,
  getPrefersReducedMotion,
  gsap,
} from '../../animation/gsapConfig';
import { computeMagneticOffset } from '../../utils/motion';

export function useFinePointerDesktop(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(pointerMq.matches && !motionMq.matches);
    sync();
    pointerMq.addEventListener('change', sync);
    motionMq.addEventListener('change', sync);
    return () => {
      pointerMq.removeEventListener('change', sync);
      motionMq.removeEventListener('change', sync);
    };
  }, []);

  return enabled;
}

interface MagnetProps {
  children: ReactNode;
  className?: string;
  maxShift?: number;
  radius?: number;
  disabled?: boolean;
}

/**
 * Adapted React Bits Magnet component powered by GSAP `quickTo`.
 * Gently pulls interactive controls (arrows, CTAs) toward the cursor on desktop
 * and springs smoothly back to rest on leave with zero per-frame React re-renders.
 */
export function Magnet({
  children,
  className = '',
  maxShift = 6,
  radius = 96,
  disabled = false,
}: MagnetProps) {
  const finePointer = useFinePointerDesktop();
  const active = finePointer && !disabled && !getPrefersReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner || !active) {
      quickXRef.current = null;
      quickYRef.current = null;
      return;
    }

    quickXRef.current = gsap.quickTo(inner, 'x', {
      duration: 0.28,
      ease: GSAP_EASE.editorial,
    });
    quickYRef.current = gsap.quickTo(inner, 'y', {
      duration: 0.28,
      ease: GSAP_EASE.editorial,
    });

    return () => {
      gsap.killTweensOf(inner);
      gsap.set(inner, { x: 0, y: 0, clearProps: 'transform' });
      quickXRef.current = null;
      quickYRef.current = null;
    };
  }, [active]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!active || e.pointerType !== 'mouse') return;
      const wrapper = wrapperRef.current;
      if (!wrapper || !quickXRef.current || !quickYRef.current) return;
      // Measure the untransformed outer wrapper (MotionSites technique #2)
      const rect = wrapper.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const offset = computeMagneticOffset(dx, dy, radius, maxShift);
      quickXRef.current(offset.x);
      quickYRef.current(offset.y);
    },
    [active, radius, maxShift]
  );

  const handlePointerLeave = useCallback(() => {
    const inner = innerRef.current;
    if (!inner || !active) return;
    // Asymmetric slower float-back on release for physical weight
    gsap.to(inner, {
      x: 0,
      y: 0,
      duration: 0.62,
      ease: GSAP_EASE.smooth,
      overwrite: 'auto',
    });
  }, [active]);

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-flex ${className}`}
    >
      <div ref={innerRef} className="inline-flex will-change-transform">
        {children}
      </div>
    </div>
  );
}

