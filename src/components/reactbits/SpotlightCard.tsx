import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import {
  GSAP_EASE,
  getPrefersReducedMotion,
  gsap,
} from '../../animation/gsapConfig';
import { useFinePointerDesktop } from './Magnet';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  radiusPx?: number;
}

/**
 * Adapted React Bits SpotlightCard component powered by GSAP `quickTo`.
 * Renders a restrained, pointer-following diffused exhibition sheen over
 * darkroom or editorial card surfaces with zero per-frame React state updates.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(117, 182, 226, 0.2)',
  radiusPx = 420,
}: SpotlightCardProps) {
  const finePointer = useFinePointerDesktop();
  const active = finePointer && !getPrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const quickOpacityRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow || !active) {
      quickOpacityRef.current = null;
      return;
    }

    quickOpacityRef.current = gsap.quickTo(glow, 'opacity', {
      duration: 0.32,
      ease: GSAP_EASE.smooth,
    });

    return () => {
      gsap.set(glow, { opacity: 0 });
      quickOpacityRef.current = null;
    };
  }, [active]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!active || e.pointerType !== 'mouse') return;
      const el = containerRef.current;
      const glow = glowRef.current;
      if (!el || !glow) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      glow.style.setProperty('--spot-x', `${xPct.toFixed(2)}%`);
      glow.style.setProperty('--spot-y', `${yPct.toFixed(2)}%`);
      quickOpacityRef.current?.(1);
    },
    [active]
  );

  const handlePointerLeave = useCallback(() => {
    quickOpacityRef.current?.(0);
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${className}`}
    >
      {children}
      {active && (
        <div
          ref={glowRef}
          aria-hidden="true"
          style={{
            opacity: 0,
            backgroundImage: `radial-gradient(${radiusPx}px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${spotlightColor}, rgba(250, 246, 238, 0.06) 40%, transparent 72%)`,
          }}
          className="absolute inset-0 pointer-events-none z-20"
        />
      )}
    </div>
  );
}
