import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../../animation/gsapConfig';

interface AnimatedContentProps {
  children: ReactNode;
  className?: string;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  delay?: number;
  duration?: number;
  scale?: number;
  /** Enables a subtle archival clip-path inset curtain reveal for photographs */
  maskReveal?: boolean;
  triggerOnScroll?: boolean;
  start?: string;
}

/**
 * Adapted React Bits AnimatedContent component powered by @gsap/react `useGSAP`
 * and GSAP ScrollTrigger. Clears transform/clipPath properties on completion so
 * inner 3D tilt or hover effects never collide with entrance animations.
 */
export function AnimatedContent({
  children,
  className = '',
  distance = 24,
  direction = 'vertical',
  reverse = false,
  delay = 0,
  duration = GSAP_DURATION.reveal,
  scale = 1,
  maskReveal = false,
  triggerOnScroll = true,
  start = 'top 90%',
}: AnimatedContentProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const el = containerRef.current;
      if (!el || getPrefersReducedMotion()) return;

      const offset = reverse ? -distance : distance;
      const fromVars: gsap.TweenVars = {
        opacity: 0,
        scale,
        ...(direction === 'vertical' ? { y: offset } : { x: offset }),
        ...(maskReveal ? { clipPath: 'inset(8% 0% 0% 0%)' } : {}),
      };

      const toVars: gsap.TweenVars = {
        opacity: 1,
        scale: 1,
        x: 0,
        y: 0,
        ...(maskReveal ? { clipPath: 'inset(0% 0% 0% 0%)' } : {}),
        duration,
        delay,
        ease: GSAP_EASE.editorial,
        clearProps: 'transform,clipPath,opacity',
      };

      if (!triggerOnScroll) {
        gsap.fromTo(el, fromVars, toVars);
        return;
      }

      gsap.set(el, fromVars);
      ScrollTrigger.create({
        trigger: el,
        start,
        once: true,
        onEnter: () => {
          gsap.to(el, toVars);
        },
      });
    },
    {
      scope: containerRef,
      dependencies: [
        distance,
        direction,
        reverse,
        delay,
        duration,
        scale,
        maskReveal,
        triggerOnScroll,
        start,
      ],
    }
  );

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
