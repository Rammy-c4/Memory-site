import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import { computeCardTilt } from '../utils/motion';
import {
  Magnet,
  TiltedCard,
  useFinePointerDesktop,
} from './reactbits';

/**
 * Backwards-compatible exports backed by the GSAP-powered React Bits primitives.
 * No element is ever controlled by competing animation libraries.
 */
export const useFinePointer = useFinePointerDesktop;
export const MagneticControl = Magnet;
export const Tilt3DCard = TiltedCard;

interface ScrollParallaxFrameProps {
  children: ReactNode;
  className?: string;
  /** Vertical scrub travel percentage (default 5 -> -5% to +5%) */
  travelPercent?: number;
}

/**
 * Subtle GSAP ScrollTrigger scrubbed image parallax wrapper inside an overflow-hidden
 * photograph container. Overscans slightly (scale 1.1) so frame edges never show,
 * and lives on a dedicated node so it never collides with hover zoom or 3D tilt.
 */
export function ScrollParallaxFrame({
  children,
  className = '',
  travelPercent = 5,
}: ScrollParallaxFrameProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner || getPrefersReducedMotion()) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        const clamped = Math.max(2, Math.min(8, travelPercent));
        gsap.fromTo(
          inner,
          { yPercent: -clamped, scale: 1.1 },
          {
            yPercent: clamped,
            scale: 1.1,
            ease: 'none',
            scrollTrigger: {
              trigger: outer,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: outerRef, dependencies: [travelPercent] }
  );

  return (
    <div ref={outerRef} className={`w-full h-full overflow-hidden ${className}`}>
      <div ref={innerRef} className="w-full h-full will-change-transform">
        {children}
      </div>
    </div>
  );
}

interface LayeredCollectionCardProps {
  children: ReactNode;
  isSelected?: boolean;
  /** Subtle horizontal 3D arc angle (e.g., +4 left flank, -4 right flank) for memory-ring depth */
  arcAngleDeg?: number;
  className?: string;
}

/**
 * Distinct interaction for Explore Events category/collection cards:
 * two subtle archival backing sheets fan apart in 3D perspective using GSAP,
 * while flanking collections angle gently inward like an archival memory arc.
 */
export function LayeredCollectionCard({
  children,
  isSelected = false,
  arcAngleDeg = 0,
  className = '',
}: LayeredCollectionCardProps) {
  const enabled = useFinePointerDesktop();
  const [hovered, setHovered] = useState(false);
  const elevated = hovered || isSelected;

  const backSheetRef = useRef<HTMLDivElement | null>(null);
  const midSheetRef = useRef<HTMLDivElement | null>(null);
  const frontPlateRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const back = backSheetRef.current;
    const mid = midSheetRef.current;
    const front = frontPlateRef.current;
    if (!back || !mid || !front) return;

    const reduced = getPrefersReducedMotion();
    const backDuration = reduced ? 0 : elevated ? 0.52 : 0.72;
    const midDuration = reduced ? 0 : elevated ? 0.46 : 0.66;
    const frontDuration = reduced ? 0 : elevated ? 0.44 : 0.62;
    const ease = elevated ? GSAP_EASE.editorial : GSAP_EASE.smooth;

    gsap.to(back, {
      y: elevated ? -8 : -3,
      x: elevated ? 7 : 3,
      rotation: elevated ? 1.4 : 0.4,
      opacity: elevated ? 0.92 : 0.55,
      duration: backDuration,
      ease,
      overwrite: 'auto',
    });

    gsap.to(mid, {
      y: elevated ? -4 : -1,
      x: elevated ? -5 : -2,
      rotation: elevated ? -1 : -0.25,
      opacity: elevated ? 0.96 : 0.7,
      duration: midDuration,
      ease,
      overwrite: 'auto',
    });

    gsap.to(front, {
      y: elevated ? -5 : 0,
      rotationX: elevated && enabled ? 2.2 : 0,
      rotationY: !elevated && enabled ? arcAngleDeg : 0,
      scale: elevated ? 1.008 : 0.988,
      duration: frontDuration,
      ease,
      overwrite: 'auto',
    });
  }, [elevated, enabled, arcAngleDeg]);

  return (
    <div
      style={{ perspective: '1100px' }}
      onPointerEnter={(e) => {
        if (enabled && e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      className={`relative pt-2.5 ${className}`}
    >
      {/* Back Archival Sheet 2 */}
      <div
        ref={backSheetRef}
        aria-hidden="true"
        className="absolute inset-x-3 top-2.5 bottom-2 bg-[#E8DCCD] border border-[#D4C3AE] pointer-events-none will-change-transform"
      />
      {/* Mid Archival Sheet 1 */}
      <div
        ref={midSheetRef}
        aria-hidden="true"
        className={`absolute inset-x-1.5 top-2.5 bottom-1 border pointer-events-none transition-colors duration-300 will-change-transform ${
          isSelected
            ? 'bg-[#EAF4FB] border-[#75B6E2]/80'
            : 'bg-[#F5EEE4] border-[#DCD0C0]'
        }`}
      />
      {/* Front Photographic Collection Plate */}
      <div ref={frontPlateRef} className="relative z-10 will-change-transform">
        {children}
      </div>
    </div>
  );
}

interface GalleryDepthPlateProps {
  children: ReactNode;
  index: number;
  className?: string;
}

/**
 * Distinct interaction for Photo Gallery items:
 * staggered 3D depth reveal via GSAP ScrollTrigger + restrained 3D hover tilt via GSAP quickTo.
 */
export function GalleryDepthPlate({
  children,
  index,
  className = '',
}: GalleryDepthPlateProps) {
  const finePointer = useFinePointerDesktop();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const figureRef = useRef<HTMLElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const quickRotX = useRef<gsap.QuickToFunc | null>(null);
  const quickRotY = useRef<gsap.QuickToFunc | null>(null);

  // Scroll-triggered 3D image-mask + blur-rise reveal via @gsap/react useGSAP
  useGSAP(
    () => {
      ensureGsapPlugins();
      const figure = figureRef.current;
      if (!figure || getPrefersReducedMotion()) return;

      gsap.set(figure, {
        opacity: 0,
        y: 26,
        rotationX: 6.5,
        scale: 0.96,
        clipPath: 'inset(7% 0% 0% 0%)',
      });

      ScrollTrigger.create({
        trigger: figure,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          gsap.fromTo(
            figure,
            {
              opacity: 0,
              y: 26,
              rotationX: 6.5,
              scale: 0.96,
              clipPath: 'inset(7% 0% 0% 0%)',
              filter: 'blur(3px)',
            },
            {
              opacity: 1,
              y: 0,
              rotationX: 0,
              scale: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              filter: 'blur(0px)',
              duration: GSAP_DURATION.reveal,
              delay: Math.min((index % 3) * 0.075, 0.22),
              ease: GSAP_EASE.editorial,
              clearProps: 'filter,transform,clipPath',
            }
          );
        },
      });
    },
    { scope: outerRef, dependencies: [index] }
  );

  // Separate inner node for GSAP quickTo hover tilt (zero conflict with scroll reveal)
  useEffect(() => {
    const el = tiltRef.current;
    if (!el || !finePointer) {
      quickRotX.current = null;
      quickRotY.current = null;
      return;
    }

    quickRotX.current = gsap.quickTo(el, 'rotationX', {
      duration: 0.42,
      ease: GSAP_EASE.editorial,
    });
    quickRotY.current = gsap.quickTo(el, 'rotationY', {
      duration: 0.42,
      ease: GSAP_EASE.editorial,
    });

    return () => {
      gsap.set(el, { rotationX: 0, rotationY: 0, clearProps: 'transform' });
      quickRotX.current = null;
      quickRotY.current = null;
    };
  }, [finePointer]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!finePointer || e.pointerType !== 'mouse') return;
      const el = tiltRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const t = computeCardTilt(nx, ny, 0.58);
      quickRotX.current?.(t.rotateX);
      quickRotY.current?.(t.rotateY);
    },
    [finePointer]
  );

  const handlePointerLeave = useCallback(() => {
    quickRotX.current?.(0);
    quickRotY.current?.(0);
  }, []);

  return (
    <div
      ref={outerRef}
      data-testid="gallery-depth-plate"
      style={{ perspective: '1050px' }}
      className={className}
    >
      <figure ref={figureRef} className="will-change-transform">
        <div
          ref={tiltRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="will-change-transform"
        >
          {children}
        </div>
      </figure>
    </div>
  );
}

interface HistoryTimelineTrackProps {
  children: ReactNode;
  className?: string;
}

/**
 * Scroll-driven vertical archive timeline container for Our History.
 * Driven by GSAP ScrollTrigger synced directly with Lenis smooth scrolling.
 */
export function HistoryTimelineTrack({
  children,
  className = '',
}: HistoryTimelineTrackProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    ensureGsapPlugins();
    const track = trackRef.current;
    const bar = progressBarRef.current;
    if (!track || !bar) return;

    if (getPrefersReducedMotion()) {
      gsap.set(bar, { scaleY: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bar,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: track,
            start: 'top 78%',
            end: 'bottom 68%',
            scrub: 0.6,
          },
        }
      );
    }, track);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={trackRef}
      data-testid="history-timeline-track"
      className={`relative ${className}`}
    >
      {/* Chronological Spine (visible on lg+ screens) */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-px bg-[#D8C9B7]"
      >
        <div
          ref={progressBarRef}
          style={{ transformOrigin: '50% 0%' }}
          className="w-full h-full bg-gradient-to-b from-[#3B85B8] via-[#75B6E2] to-[#3B85B8] will-change-transform"
        />
      </div>
      {children}
    </div>
  );
}

interface HistoryTimelineItemProps {
  year: string;
  index: number;
  photoSlot: ReactNode;
  metaSlot: ReactNode;
}

/**
 * Individual milestone inside Our History powered by GSAP ScrollTrigger:
 * reveals cleanly and creates subtle multi-depth scroll parallax between
 * the archival photograph and its chronological ledger.
 */
export function HistoryTimelineItem({
  year,
  index,
  photoSlot,
  metaSlot,
}: HistoryTimelineItemProps) {
  const itemRef = useRef<HTMLDivElement | null>(null);
  const nodeRef = useRef<HTMLSpanElement | null>(null);
  const photoOuterRef = useRef<HTMLDivElement | null>(null);
  const photoInnerRef = useRef<HTMLDivElement | null>(null);
  const metaOuterRef = useRef<HTMLDivElement | null>(null);
  const metaInnerRef = useRef<HTMLDivElement | null>(null);
  const isReversed = index % 2 === 1;

  useEffect(() => {
    ensureGsapPlugins();
    const item = itemRef.current;
    if (!item || getPrefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1. Center milestone node reveal
      if (nodeRef.current) {
        gsap.fromTo(
          nodeRef.current,
          { opacity: 0, scale: 0.65 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.45,
            ease: GSAP_EASE.editorial,
            scrollTrigger: {
              trigger: item,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      // 2. Blur-rise entrance on outer slots (blur applied only on enter)
      if (photoOuterRef.current) {
        const target = photoOuterRef.current;
        gsap.set(target, { opacity: 0, y: 22 });
        ScrollTrigger.create({
          trigger: item,
          start: 'top 88%',
          once: true,
          onEnter: () => {
            gsap.fromTo(
              target,
              { opacity: 0, y: 22, filter: 'blur(4px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: GSAP_DURATION.reveal,
                ease: GSAP_EASE.editorial,
                clearProps: 'filter,transform',
              }
            );
          },
        });
      }

      if (metaOuterRef.current) {
        const target = metaOuterRef.current;
        gsap.set(target, { opacity: 0, y: 26 });
        ScrollTrigger.create({
          trigger: item,
          start: 'top 88%',
          once: true,
          onEnter: () => {
            gsap.fromTo(
              target,
              { opacity: 0, y: 26, filter: 'blur(4px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: GSAP_DURATION.reveal,
                delay: 0.08,
                ease: GSAP_EASE.editorial,
                clearProps: 'filter,transform',
              }
            );
          },
        });
      }

      // 3. Multi-depth scrubbed vertical parallax on separate inner wrappers
      if (photoInnerRef.current) {
        gsap.fromTo(
          photoInnerRef.current,
          { y: 18 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      }

      if (metaInnerRef.current) {
        gsap.fromTo(
          metaInnerRef.current,
          { y: 30 },
          {
            y: -10,
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      }
    }, item);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={itemRef}
      data-testid="history-timeline-item"
      className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
    >
      {/* Center Timeline Year Node (desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex-col items-center"
      >
        <span
          ref={nodeRef}
          className="w-3.5 h-3.5 rounded-full bg-[#FAF6EE] border-[2.5px] border-[#3B85B8] shadow-[0_0_0_5px_rgba(242,234,224,0.95)]"
        />
      </div>

      {/* Photograph Plane (shallower scroll parallax depth) */}
      <div
        ref={photoOuterRef}
        className={`lg:col-span-6 ${
          isReversed ? 'lg:order-2 lg:pl-6' : 'lg:order-1 lg:pr-6'
        }`}
      >
        <div ref={photoInnerRef} className="will-change-transform">
          {photoSlot}
        </div>
      </div>

      {/* Chronological Ledger Plane (deeper scroll parallax depth) */}
      <div
        ref={metaOuterRef}
        className={`lg:col-span-6 ${
          isReversed
            ? 'lg:order-1 lg:pr-10 lg:text-right'
            : 'lg:order-2 lg:pl-10 lg:text-left'
        }`}
      >
        <div ref={metaInnerRef} className="will-change-transform">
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
          </div>
          {metaSlot}
        </div>
      </div>
    </div>
  );
}
