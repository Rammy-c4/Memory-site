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

interface ScrollStackProps {
  children: ReactNode;
  className?: string;
}

/**
 * Adapted React Bits ScrollStack container powered by @gsap/react `useGSAP`
 * and GSAP ScrollTrigger synced with Lenis. Renders an archival progress rail
 * alongside layered historical milestone plates without hijacking scroll.
 */
export function ScrollStack({ children, className = '' }: ScrollStackProps) {
  const stackRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const stack = stackRef.current;
      const bar = progressRef.current;
      if (!stack || !bar) return;

      if (getPrefersReducedMotion()) {
        gsap.set(bar, { scaleY: 1 });
        return;
      }

      gsap.fromTo(
        bar,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stack,
            start: 'top 76%',
            end: 'bottom 70%',
            scrub: 0.55,
          },
        }
      );
    },
    { scope: stackRef }
  );

  return (
    <div
      ref={stackRef}
      data-testid="history-scroll-stack"
      className={`relative ${className}`}
    >
      {/* Chronological Spine Rail (desktop lg+) */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute left-5 top-4 bottom-4 w-px bg-[#D8C9B7]"
      >
        <div
          ref={progressRef}
          style={{ transformOrigin: '50% 0%' }}
          className="w-full h-full bg-gradient-to-b from-[#3B85B8] via-[#75B6E2] to-[#3B85B8] will-change-transform"
        />
      </div>

      <div className="space-y-10 lg:space-y-14 lg:pl-14">{children}</div>
    </div>
  );
}

interface ScrollStackItemProps {
  year: string;
  index: number;
  total: number;
  photoSlot: ReactNode;
  metaSlot: ReactNode;
}

/**
 * Individual layered milestone plate inside ScrollStack:
 * - On desktop (lg+), plates gently stack via sticky top offsets and tuck back
 *   subtly in scale/depth as subsequent eras rise over them, with subtle internal
 *   parallax between photograph and chronological ledger.
 * - On mobile and reduced-motion, flows naturally with zero sticky traps.
 */
export function ScrollStackItem({
  year,
  index,
  total,
  photoSlot,
  metaSlot,
}: ScrollStackItemProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const photoParallaxRef = useRef<HTMLDivElement | null>(null);
  const metaParallaxRef = useRef<HTMLDivElement | null>(null);
  const isReversed = index % 2 === 1;
  const isLast = index === total - 1;

  useGSAP(
    () => {
      ensureGsapPlugins();
      const wrapper = wrapperRef.current;
      const card = cardRef.current;
      if (!wrapper || !card || getPrefersReducedMotion()) return;

      const mm = gsap.matchMedia();

      // Gentle entrance reveal across all viewports
      gsap.set(card, { opacity: 0, y: 26 });
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          gsap.to(card, {
            opacity: 1,
            y: 0,
            duration: GSAP_DURATION.reveal,
            ease: GSAP_EASE.editorial,
            clearProps: 'opacity',
          });
        },
      });

      // Desktop-only layered scroll-stack depth tuck + internal parallax
      mm.add('(min-width: 1024px)', () => {
        if (!isLast) {
          gsap.to(card, {
            scale: 0.962,
            y: -8,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 140px',
              end: 'bottom 110px',
              scrub: 0.55,
            },
          });
        }

        if (photoParallaxRef.current) {
          gsap.fromTo(
            photoParallaxRef.current,
            { y: 14 },
            {
              y: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        if (metaParallaxRef.current) {
          gsap.fromTo(
            metaParallaxRef.current,
            { y: 20 },
            {
              y: -10,
              ease: 'none',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }
      });

      return () => mm.revert();
    },
    { scope: wrapperRef, dependencies: [index, total, isLast] }
  );

  // Staggered sticky top offset on desktop creates an authentic layered archive stack
  const stickyTopPx = 96 + Math.min(index, 4) * 20;

  return (
    <div
      ref={wrapperRef}
      data-testid="history-timeline-item"
      style={{
        top: `${stickyTopPx}px`,
        zIndex: 10 + index,
      }}
      className="relative lg:sticky"
    >
      {/* Chronological Spine Node (desktop lg+) */}
      <div
        aria-hidden="true"
        className="hidden lg:flex absolute -left-[43px] top-12 z-20 items-center justify-center"
      >
        <span className="w-3.5 h-3.5 rounded-full bg-[#FAF6EE] border-[2.5px] border-[#3B85B8] shadow-[0_0_0_5px_rgba(242,234,224,0.95)]" />
      </div>

      {/* Layered Archival Milestone Plate */}
      <div
        ref={cardRef}
        className="bg-[#FAF6EE] border border-[#DFD1C0] shadow-[0_24px_54px_-32px_rgba(36,22,16,0.28),0_2px_10px_-4px_rgba(36,22,16,0.06)] p-5 sm:p-7 lg:p-9 will-change-transform"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Archival Photograph Plane */}
          <div
            className={`lg:col-span-6 ${
              isReversed ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <div ref={photoParallaxRef} className="will-change-transform">
              {photoSlot}
            </div>
          </div>

          {/* Chronological Ledger Plane */}
          <div
            className={`lg:col-span-6 ${
              isReversed
                ? 'lg:order-1 lg:pr-4 lg:text-right'
                : 'lg:order-2 lg:pl-4 lg:text-left'
            }`}
          >
            <div ref={metaParallaxRef} className="will-change-transform">
              <div
                className={`inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#3B85B8] mb-3 ${
                  isReversed ? 'lg:flex-row-reverse' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#75B6E2]"
                />
                <span>{year}</span>
                <span aria-hidden="true" className="text-[#C7B6A4]">
                  ·
                </span>
                <span className="text-[#846A5A] tabular-nums">
                  {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                </span>
              </div>
              {metaSlot}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
