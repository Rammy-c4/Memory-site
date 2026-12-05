import { useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useGSAP } from '@gsap/react';
import {
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { ArchiveEvent } from '../types/archive';
import { getEventYear } from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import {
  computeCircularTrailItemPose,
  computeCircularTrailPhase,
} from '../utils/waltonScroll';
import { ArchivalImage } from './ArchivalImage';

interface ArchiveCircularTrailProps {
  events: ArchiveEvent[];
  onOpenEvent: (event: ArchiveEvent) => void;
}

const HEADLINE_WORDS = ['Through', 'the', 'archive'] as const;

const ACCENT_CHIPS: ReadonlyArray<{
  id: string;
  sizeClass: string;
  surfaceClass: string;
}> = [
  {
    id: 'chip-1',
    sizeClass: 'w-7 h-7 rounded-[9px]',
    surfaceClass: 'bg-[#C6DFF4]/55 border border-white/75 backdrop-blur-md',
  },
  {
    id: 'chip-2',
    sizeClass: 'w-5 h-5 rounded-full',
    surfaceClass: 'bg-[#3A271E]/24 border border-white/60 backdrop-blur-md',
  },
  {
    id: 'chip-3',
    sizeClass: 'w-8 h-6 rounded-[10px]',
    surfaceClass: 'bg-[#FBF8F2]/80 border border-[#8BB5D8]/45 backdrop-blur-md',
  },
  {
    id: 'chip-4',
    sizeClass: 'w-5 h-5 rounded-[7px]',
    surfaceClass: 'bg-[#8BB5D8]/40 border border-white/70 backdrop-blur-md',
  },
  {
    id: 'chip-5',
    sizeClass: 'w-6 h-6 rounded-full',
    surfaceClass: 'bg-[#241812]/16 border border-white/65 backdrop-blur-md',
  },
];

/**
 * Scene 2 — Pinned Scroll-to-Orbit Archive Trail ("Through the archive").
 *
 * Desktop (>= 768px, motion enabled):
 * - Pins for a smooth scrubbed scroll window while archival event photographs and
 *   subtle frosted tonal chips orbit clockwise along an elliptical ring around a
 *   protected center typography stage.
 * - Beat 1 reveals the editorial lead-in statement; Beat 2 reveals "Through the archive"
 *   word-by-word as the constellation blooms and revolves.
 * - Clicking any orbiting photograph opens its full Event Detail view.
 *
 * Mobile (< 768px) & prefers-reduced-motion:
 * - Unpinned natural editorial layout with crisp clickable photographs and zero overflow.
 */
export function ArchiveCircularTrail({
  events,
  onOpenEvent,
}: ArchiveCircularTrailProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const chipRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);

  const orbitEvents = useMemo(() => {
    const uniqueByCover: ArchiveEvent[] = [];
    const seen = new Set<string>();
    for (const evt of events) {
      if (!seen.has(evt.coverImageUrl)) {
        seen.add(evt.coverImageUrl);
        uniqueByCover.push(evt);
      }
      if (uniqueByCover.length >= 7) break;
    }
    return uniqueByCover;
  }, [events]);

  const dateSpanLabel = useMemo(() => {
    if (events.length === 0) return '1998 — 2026';
    const years = events
      .map((e) => Number.parseInt(getEventYear(e.date), 10))
      .filter((y) => Number.isFinite(y))
      .sort((a, b) => a - b);
    if (years.length === 0) return '1998 — 2026';
    return `${years[0]} — ${years[years.length - 1]}`;
  }, [events]);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage || orbitEvents.length === 0) return;
      if (prefersReducedMotion || getPrefersReducedMotion()) return;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        const renderProgress = (progress: number) => {
          const vw = stage.clientWidth || window.innerWidth;
          const vh = stage.clientHeight || window.innerHeight;
          const phase = computeCircularTrailPhase(progress);

          if (introRef.current) {
            introRef.current.style.opacity = phase.introOpacity.toFixed(3);
            introRef.current.style.transform = `translate3d(0, ${phase.introY.toFixed(1)}px, 0)`;
          }

          if (headingRef.current) {
            headingRef.current.style.opacity = phase.headingOpacity.toFixed(3);
            headingRef.current.style.transform = `translate3d(0, ${phase.headingY.toFixed(1)}px, 0)`;
          }

          wordRefs.current.forEach((wordEl, idx) => {
            if (!wordEl) return;
            const localStart = idx * 0.24;
            const localEnd = localStart + 0.52;
            const t = Math.max(
              0,
              Math.min(1, (phase.headingReveal - localStart) / Math.max(0.01, localEnd - localStart))
            );
            const eased = t * t * (3 - 2 * t);
            wordEl.style.opacity = eased.toFixed(3);
            wordEl.style.transform = `translate3d(0, ${((1 - eased) * 22).toFixed(1)}px, 0)`;
          });

          if (ringRef.current) {
            ringRef.current.style.opacity = (phase.orbitPresence * 0.65).toFixed(3);
            ringRef.current.style.transform = `translate(-50%, -50%) rotate(${(progress * 42).toFixed(1)}deg)`;
          }

          orbitEvents.forEach((_, idx) => {
            const el = itemRefs.current[idx];
            if (!el) return;
            const pose = computeCircularTrailItemPose(idx, orbitEvents.length, progress, vw, vh);
            el.style.transform = `translate3d(calc(-50% + ${pose.x.toFixed(1)}px), calc(-50% + ${pose.y.toFixed(
              1
            )}px), 0) rotate(${pose.rotateDeg.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
            el.style.opacity = pose.opacity.toFixed(3);
            el.style.zIndex = String(pose.zIndex);
            el.style.pointerEvents = pose.interactive ? 'auto' : 'none';
          });

          ACCENT_CHIPS.forEach((_, idx) => {
            const chipEl = chipRefs.current[idx];
            if (!chipEl) return;
            const pose = computeCircularTrailItemPose(idx, ACCENT_CHIPS.length, progress, vw, vh, {
              radiusMultiplier: 1.07,
              angleOffsetRad: Math.PI / Math.max(1, orbitEvents.length),
              isAccentChip: true,
            });
            chipEl.style.transform = `translate3d(calc(-50% + ${pose.x.toFixed(1)}px), calc(-50% + ${pose.y.toFixed(
              1
            )}px), 0) rotate(${(pose.rotateDeg * 3.5).toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
            chipEl.style.opacity = pose.opacity.toFixed(3);
            chipEl.style.zIndex = String(pose.zIndex);
          });

          if (progressRef.current) {
            progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
          }
        };

        renderProgress(0);

        const proxy = { value: 0 };
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 2.15)}`,
            pin: true,
            scrub: 0.72,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => renderProgress(self.progress),
          },
        });

        tl.to(proxy, {
          value: 1,
          duration: 1,
          ease: 'none',
          onUpdate: () => renderProgress(proxy.value),
        });

        const handleResize = () => renderProgress(tl.scrollTrigger?.progress ?? 0);
        window.addEventListener('resize', handleResize, { passive: true });

        return () => {
          window.removeEventListener('resize', handleResize);
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [orbitEvents, prefersReducedMotion] }
  );

  if (orbitEvents.length === 0) return null;

  return (
    <section
      id="chapter-orbit"
      ref={sectionRef}
      aria-labelledby="archive-orbit-title"
      data-testid="archive-circular-trail"
      data-scroll-chapter="Through the Archive"
      className={`walton-orbit-section relative border-b border-[var(--ivory-divider)] overflow-hidden ${
        prefersReducedMotion ? 'is-reduced' : ''
      }`}
    >
      {/* Illuminated Warm Ivory + Subtle Chocolate & Soft Baby-Blue Atmospheric Field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_56%_60%_at_24%_26%,rgba(255,252,245,0.92),transparent_68%),radial-gradient(ellipse_52%_56%_at_78%_30%,rgba(176,210,238,0.42),transparent_70%),radial-gradient(ellipse_62%_50%_at_50%_88%,rgba(60,39,29,0.16),transparent_72%)]"
      />

      {/* Desktop Pinned Scroll-to-Orbit Stage */}
      <div
        ref={stageRef}
        className="walton-orbit__desktop relative hidden md:flex items-center justify-center h-[100svh] min-h-[680px] w-full overflow-hidden"
      >
        {/* Subtle Architectural Orbit Guide Ring */}
        <div
          ref={ringRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 w-[min(74vw,1060px)] h-[min(66vh,590px)] rounded-full border border-dashed border-[#241812]/12 will-change-transform"
        />

        {/* Orbiting Frosted Architectural Accent Chips */}
        {ACCENT_CHIPS.map((chip, idx) => (
          <span
            key={chip.id}
            ref={(el) => {
              chipRefs.current[idx] = el;
            }}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className={`pointer-events-none absolute left-1/2 top-1/2 will-change-transform ${chip.sizeClass} ${chip.surfaceClass}`}
          />
        ))}

        {/* Orbiting Clickable Archival Event Photographs */}
        {orbitEvents.map((event, idx) => {
          const year = getEventYear(event.date);
          const isHovered = hoveredEventId === event.id;
          const aspectClass = idx % 3 === 1 ? 'aspect-[4/5] w-[clamp(112px,11.5vw,166px)]' : 'aspect-[4/3] w-[clamp(144px,14.8vw,214px)]';

          return (
            <button
              key={`orbit-${event.id}`}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              data-orbit-item={idx}
              data-memory-cursor
              onPointerEnter={() => {
                setHoveredEventId(event.id);
                preloadEventAssets(event, 1);
              }}
              onPointerLeave={() => setHoveredEventId((prev) => (prev === event.id ? null : prev))}
              onFocus={() => {
                setHoveredEventId(event.id);
                preloadEventAssets(event, 1);
              }}
              onBlur={() => setHoveredEventId((prev) => (prev === event.id ? null : prev))}
              onClick={() => onOpenEvent(event)}
              aria-label={`Open ${event.title} (${year})`}
              style={{ opacity: 0, pointerEvents: 'none' }}
              className={`group absolute left-1/2 top-1/2 text-left rounded-[22px] p-2 glass-ivory-panel hover:border-white cursor-pointer will-change-transform transition-[border-color,box-shadow] duration-300 ${
                isHovered ? 'shadow-[0_28px_58px_-22px_rgba(36,24,18,0.44)]' : ''
              }`}
            >
              <span className={`relative block overflow-hidden rounded-[14px] bg-[#E2D9CB] ${aspectClass}`}>
                <ArchivalImage
                  src={event.coverImageUrl}
                  alt={event.title}
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  skeletonTone="light"
                  className="w-full h-full"
                  imgClassName="object-center transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1E140F]/72 via-[#1E140F]/10 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 pointer-events-none"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-2 text-[#FAF6EE] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-300 pointer-events-none"
                >
                  <span className="font-serif text-sm leading-tight truncate">{event.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#C6DFF4] shrink-0" />
                </span>
              </span>
              <span className="mt-1.5 px-1 flex items-center justify-between gap-2 font-mono text-[11px] text-[#5B483D] tabular-nums">
                <span className="truncate max-w-[130px]">{event.category}</span>
                <span className="text-[#44749A] shrink-0">{year}</span>
              </span>
            </button>
          );
        })}

        {/* Protected Center Editorial Typography Stage */}
        <div className="relative z-20 pointer-events-none max-w-xl px-6 text-center">
          {/* Beat 1 — Opening Lead-In Statement */}
          <div
            ref={introRef}
            style={{ opacity: 0 }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 will-change-transform"
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#44749A]">
              01 · Archive Orbit · {dateSpanLabel}
            </p>
            <p className="mt-4 font-serif text-2xl lg:text-[32px] leading-[1.28] tracking-[-0.015em] text-[#241812]">
              Every gathering leaves a luminous trace — photographs, recitals, and shared evenings
              revolving inside one living archive.
            </p>
          </div>

          {/* Beat 2 — Centered Display Headline */}
          <div ref={headingRef} style={{ opacity: 0 }} className="will-change-transform">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#5B483D] tabular-nums">
              01 · Archive Orbit · {dateSpanLabel}
            </p>
            <h2
              id="archive-orbit-title"
              className="mt-3 font-serif text-[clamp(3.25rem,5.8vw,5.4rem)] font-normal leading-[0.98] tracking-[-0.025em] text-[#241812]"
            >
              {HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={word}
                  ref={(el) => {
                    wordRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  className={`inline-block will-change-transform ${idx < HEADLINE_WORDS.length - 1 ? 'mr-[0.24em]' : ''} ${
                    word === 'archive' ? 'italic text-[#44749A]' : ''
                  }`}
                >
                  {word}
                </span>
              ))}
            </h2>
            <p className="mt-4 mx-auto max-w-sm text-[15px] leading-relaxed text-[#5B483D]">
              Select any orbiting photograph to step directly inside its full archival dossier.
            </p>
          </div>
        </div>

        {/* Bottom Quiet Scroll-to-Orbit Scrub Indicator */}
        <div className="archive-container absolute inset-x-0 bottom-7 z-30 pointer-events-none flex items-center justify-between gap-6">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#5B483D]">
            Scroll to orbit
          </span>
          <div className="h-[2px] w-36 rounded-full bg-[#241812]/12 overflow-hidden">
            <div
              ref={progressRef}
              style={{ transform: 'scaleX(0)' }}
              className="h-full w-full origin-left bg-gradient-to-r from-[#241812] via-[#44749A] to-[#8BB5D8] will-change-transform"
            />
          </div>
          <span className="font-mono text-xs tabular-nums text-[#5B483D]">
            {orbitEvents.length} orbiting plates
          </span>
        </div>
      </div>

      {/* Mobile & Reduced-Motion Unpinned Fallback */}
      <div className="walton-orbit__fallback md:hidden archive-container relative z-10 py-16">
        <div className="pb-6 border-b border-[var(--ivory-divider)]">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#44749A] tabular-nums">
            01 · Archive Orbit · {dateSpanLabel}
          </p>
          <h2 className="mt-2 font-serif text-4xl font-normal tracking-[-0.02em] text-[#241812]">
            Through the <em className="italic text-[#44749A]">archive</em>
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5B483D]">
            Every gathering leaves a luminous trace — select any photograph to explore its full
            archival story.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {orbitEvents.map((event) => {
            const year = getEventYear(event.date);
            return (
              <button
                key={`mobile-orbit-${event.id}`}
                type="button"
                onClick={() => onOpenEvent(event)}
                className="group w-full text-left rounded-[22px] p-3 glass-ivory-panel cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full rounded-[14px] overflow-hidden bg-[#E2D9CB]">
                  <ArchivalImage
                    src={event.coverImageUrl}
                    alt={event.title}
                    skeletonTone="light"
                    className="w-full h-full"
                    imgClassName="archive-media-zoom"
                  />
                </div>
                <div className="mt-3 px-1 flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl text-[#241812] group-hover:text-[#44749A] transition-colors truncate">
                      {event.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[#5B483D] tabular-nums">
                      {year} · {event.category}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#44749A] shrink-0" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
