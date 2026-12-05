import { useEffect, useMemo, useRef } from 'react';
import {
  GSAP_EASE,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { EventTransitionOrigin } from '../utils/motion';

interface EventCardExpandOverlayProps {
  origin: EventTransitionOrigin | null;
  onComplete: () => void;
}

/**
 * GSAP timeline-driven shared-element expansion bridge that smoothly expands
 * a clicked event card's photograph into the Event Detail cover stage.
 */
export function EventCardExpandOverlay({
  origin,
  onComplete,
}: EventCardExpandOverlayProps) {
  const plateRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = getPrefersReducedMotion();

  const geometry = useMemo(() => {
    if (!origin || typeof window === 'undefined') return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padX = vw >= 1024 ? 48 : vw >= 640 ? 32 : 20;
    const containerWidth = Math.min(vw, 1360);
    const targetWidth = Math.max(240, containerWidth - padX * 2);
    const targetHeight = Math.min((targetWidth * 9) / 16, vh * 0.76);
    const targetLeft = (vw - targetWidth) / 2;
    const targetTop = vw >= 640 ? 276 : 250;

    return {
      targetLeft,
      targetTop,
      targetWidth,
      targetHeight,
      initialX: origin.rect.left - targetLeft,
      initialY: origin.rect.top - targetTop,
      initialScaleX: Math.max(0.15, origin.rect.width / targetWidth),
      initialScaleY: Math.max(0.15, origin.rect.height / targetHeight),
    };
  }, [origin]);

  useEffect(() => {
    if (!origin) return;
    if (reducedMotion || !geometry) {
      onComplete();
      return;
    }

    const plate = plateRef.current;
    if (!plate) {
      onComplete();
      return;
    }

    const tl = gsap.timeline({
      onComplete,
    });

    tl.fromTo(
      plate,
      {
        x: geometry.initialX,
        y: geometry.initialY,
        scaleX: geometry.initialScaleX,
        scaleY: geometry.initialScaleY,
        borderRadius: 16,
        opacity: 0.98,
      },
      {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        borderRadius: 0,
        duration: 0.34,
        ease: GSAP_EASE.cinematic,
      }
    ).to(
      plate,
      {
        opacity: 0,
        duration: 0.16,
        ease: GSAP_EASE.smooth,
      },
      '-=0.05'
    );

    return () => {
      tl.kill();
    };
  }, [origin, geometry, reducedMotion, onComplete]);

  if (!origin || !geometry || reducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden"
    >
      <div
        ref={plateRef}
        key={`${origin.slug}-${origin.rect.top}`}
        style={{
          position: 'fixed',
          top: geometry.targetTop,
          left: geometry.targetLeft,
          width: geometry.targetWidth,
          height: geometry.targetHeight,
          transformOrigin: 'top left',
        }}
        className="overflow-hidden shadow-2xl bg-[#241610] will-change-transform"
      >
        <img
          src={origin.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}
