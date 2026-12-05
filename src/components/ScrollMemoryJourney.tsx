import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { getPrefersReducedMotion } from '../animation/gsapConfig';
import type { ArchiveEvent } from '../types/archive';
import { formatEditorialDate, getEventYear } from '../utils/archiveLogic';
import {
  buildMemoryJourneyEvents,
  computeScrollJourneyCardPose,
} from '../utils/cinematic3d';
import { preloadEventAssets } from '../utils/imagePreload';
import { dtLerpFactor, lerpStep } from '../utils/motion';
import { AmbientParticlesCanvas } from './AmbientParticlesCanvas';
import { ArchivalImage } from './ArchivalImage';
import { TiltedCard } from './reactbits';

interface ScrollMemoryJourneyProps {
  events: ArchiveEvent[];
  onOpenEvent: (event: ArchiveEvent) => void;
}

/**
 * Scroll-driven 3D Memory Journey inside the homepage's "Our History" section:
 * - Presents real published chronological archive events along a true CSS 3D
 *   Z-axis perspective stage on desktop (lg+) with natural user-controlled scroll.
 * - Upcoming memories remain visible deeper in -Z with alternating horizontal
 *   offsets and gentle inward rotation to build anticipation as the visitor scrolls.
 * - Smoothly interpolates visual scroll progress via a self-stopping rAF loop
 *   without ever delaying or hijacking the visitor's actual scroll input.
 * - Renders cleanly as a readable vertical stack on mobile/tablet and reduced motion.
 */
export function ScrollMemoryJourney({
  events,
  onOpenEvent,
}: ScrollMemoryJourneyProps) {
  const journeyEvents = useMemo(() => buildMemoryJourneyEvents(events, 6), [events]);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [is3DEnabled, setIs3DEnabled] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return (
      window.matchMedia('(min-width: 1024px)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !getPrefersReducedMotion()
    );
  });
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollAnimRef = useRef({
    targetFloat: 0,
    currentFloat: 0,
    lastTime: 0,
    rafId: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () =>
      setIs3DEnabled(desktopMq.matches && !motionMq.matches && !getPrefersReducedMotion());
    sync();
    desktopMq.addEventListener('change', sync);
    motionMq.addEventListener('change', sync);
    return () => {
      desktopMq.removeEventListener('change', sync);
      motionMq.removeEventListener('change', sync);
    };
  }, []);

  const apply3DPoses = useCallback(
    (activeFloat: number) => {
      const count = journeyEvents.length;
      if (count === 0) return;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const pose = computeScrollJourneyCardPose(i, activeFloat);
        el.style.transform = `translate3d(${pose.translateX}px, ${pose.translateY}px, ${pose.translateZ}px) rotateX(${pose.rotateX}deg) rotateY(${pose.rotateY}deg) scale(${pose.scale})`;
        el.style.opacity = String(pose.opacity);
        el.style.zIndex = String(pose.zIndex);
        el.style.pointerEvents = pose.isInteractive ? 'auto' : 'none';
        el.style.visibility = pose.isVisible ? 'visible' : 'hidden';
      }

      if (progressBarRef.current) {
        const ratio = count > 1 ? Math.max(0, Math.min(1, activeFloat / (count - 1))) : 1;
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      const nearest = Math.max(0, Math.min(count - 1, Math.round(activeFloat)));
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));
    },
    [journeyEvents.length]
  );

  useEffect(() => {
    if (!is3DEnabled || journeyEvents.length <= 1) return;
    const runway = runwayRef.current;
    if (!runway) return;

    const s = scrollAnimRef.current;

    const computeTargetFloat = () => {
      const rect = runway.getBoundingClientRect();
      const maxScrollable = Math.max(1, rect.height - window.innerHeight * 0.82);
      const scrolled = Math.max(0, Math.min(maxScrollable, -rect.top + 88));
      const progress = scrolled / maxScrollable;
      return progress * (journeyEvents.length - 1);
    };

    const tick = (now: number) => {
      s.rafId = 0;
      const dt =
        s.lastTime > 0 ? Math.min(0.05, Math.max(0.004, (now - s.lastTime) / 1000)) : 1 / 60;
      s.lastTime = now;

      const factor = dtLerpFactor(10.5, dt);
      s.currentFloat = lerpStep(s.currentFloat, s.targetFloat, factor);

      if (Math.abs(s.targetFloat - s.currentFloat) <= 0.0008) {
        s.currentFloat = s.targetFloat;
        s.lastTime = 0;
        apply3DPoses(s.currentFloat);
        return;
      }

      apply3DPoses(s.currentFloat);
      s.rafId = window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!s.rafId) {
        s.rafId = window.requestAnimationFrame(tick);
      }
    };

    // Initial placement immediately without lag
    s.targetFloat = computeTargetFloat();
    s.currentFloat = s.targetFloat;
    apply3DPoses(s.currentFloat);

    const onScrollOrResize = () => {
      s.targetFloat = computeTargetFloat();
      schedule();
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };
  }, [is3DEnabled, journeyEvents.length, apply3DPoses]);

  const scrollToMilestone = useCallback(
    (targetIdx: number) => {
      const runway = runwayRef.current;
      if (!runway || journeyEvents.length <= 1) return;
      const rect = runway.getBoundingClientRect();
      const runwayTopDoc = rect.top + window.scrollY;
      const maxScrollable = Math.max(1, rect.height - window.innerHeight * 0.82);
      const ratio = targetIdx / (journeyEvents.length - 1);
      const destinationY = Math.max(0, runwayTopDoc - 88 + ratio * maxScrollable);
      window.scrollTo({ top: destinationY, behavior: 'smooth' });
    },
    [journeyEvents.length]
  );

  if (journeyEvents.length === 0) return null;

  const activeEvent = journeyEvents[activeIndex] ?? journeyEvents[0];
  const runwayHeightPx = Math.max(660, 680 + (journeyEvents.length - 1) * 430);

  // Mobile, tablet, or reduced-motion: crisp, natural vertical archival plates (zero sticky lock)
  if (!is3DEnabled || journeyEvents.length === 1) {
    return (
      <div
        data-testid="scroll-memory-journey-stack"
        className="history-mobile-timeline mt-10 space-y-8"
      >
        {journeyEvents.map((event, idx) => {
          const locationLabel = [event.venue, event.location].filter(Boolean).join(' · ');
          return (
            <article
              key={event.id}
              data-testid="history-timeline-item"
              className="history-mobile-card bg-[#FAF6EE] border border-[#DFD1C0] shadow-[0_18px_42px_-28px_rgba(36,22,16,0.22)] p-5 sm:p-7"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-6">
                  <button
                    type="button"
                    data-memory-cursor
                    data-cursor-label="VIEW MEMORY"
                    onClick={() => onOpenEvent(event)}
                    aria-label={`Open event: ${event.title}`}
                    className="group relative block w-full aspect-[16/10] overflow-hidden bg-[#FFFDF8] p-2 border border-[#DFD1C0] hover:border-[#75B6E2] transition-colors cursor-pointer text-left"
                  >
                    <div className="relative w-full h-full overflow-hidden">
                      <ArchivalImage
                        src={event.coverImageUrl}
                        alt={event.title}
                        skeletonTone="light"
                        className="w-full h-full"
                        imgClassName="archive-media-zoom"
                      />
                    </div>
                  </button>
                </div>

                <div className="md:col-span-6">
                  <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#3B85B8] mb-2.5">
                    <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#75B6E2]" />
                    <span>{getEventYear(event.date)}</span>
                    <span aria-hidden="true" className="text-[#C7B6A4]">
                      ·
                    </span>
                    <span className="text-[#846A5A] tabular-nums">
                      {String(idx + 1).padStart(2, '0')} / {String(journeyEvents.length).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-serif text-3xl font-normal text-[#241610] leading-tight">
                    {event.title}
                  </h3>
                  <p className="mt-2 font-mono text-xs text-[#846A5A] tabular-nums">
                    {formatEditorialDate(event.date)}
                    {locationLabel ? ` · ${locationLabel}` : ''}
                  </p>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => onOpenEvent(event)}
                      className="group/hist inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDF8] border border-[#DFD1C0] text-[#241610] text-xs font-medium hover:border-[#75B6E2] hover:text-[#3B85B8] transition-colors duration-200 cursor-pointer"
                    >
                      <span>Open event</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#3B85B8]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={runwayRef}
      data-testid="scroll-memory-journey"
      data-active-index={activeIndex}
      data-active-slug={activeEvent?.slug ?? ''}
      style={{ height: `${runwayHeightPx}px` }}
      className="relative mt-10"
    >
      {/* Sticky 3D Perspective Stage (overflow-x-clip preserves native sticky behavior) */}
      <div
        data-testid="memory-journey-stage"
        className="sticky top-24 h-[min(74vh,610px)] flex flex-col justify-between"
      >
        {/* Subtle Ambient Light Motes behind 3D Memory Cards */}
        <AmbientParticlesCanvas
          accentCategory={activeEvent?.category}
          tone="light"
          className="absolute -inset-x-6 inset-y-0 w-[calc(100%+3rem)] h-full z-0"
        />

        {/* Perspective Depth Corridor */}
        <div
          style={{
            perspective: '1400px',
            perspectiveOrigin: '50% 48%',
          }}
          className="relative z-10 flex-1 flex items-center justify-center"
        >
          {journeyEvents.map((event, idx) => {
            const year = getEventYear(event.date);
            const locationLabel = [event.venue, event.location].filter(Boolean).join(', ');
            const isCurrent = idx === activeIndex;
            const summaryText = event.description || event.coverImageCaption || event.subtitle;

            return (
              <div
                key={event.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-testid="history-timeline-item"
                data-journey-index={idx}
                data-journey-active={isCurrent ? 'true' : 'false'}
                className="absolute w-full max-w-[1040px] origin-center"
              >
                <TiltedCard intensity={0.58} sheenTone="cream">
                  <div className="bg-[#FAF6EE] border border-[#DFD1C0] shadow-[0_32px_72px_-36px_rgba(36,22,16,0.3),0_4px_16px_-6px_rgba(36,22,16,0.08)] p-6 xl:p-8">
                    <div className="grid grid-cols-12 gap-7 xl:gap-10 items-center">
                      {/* Archival Photograph Plane */}
                      <div className="col-span-7">
                        <button
                          type="button"
                          data-testid={isCurrent ? 'memory-journey-card-active' : undefined}
                          data-memory-cursor
                          data-cursor-label="VIEW MEMORY"
                          onPointerEnter={() => preloadEventAssets(event, 2)}
                          onFocus={() => preloadEventAssets(event, 2)}
                          onClick={() => onOpenEvent(event)}
                          aria-label={`Open event: ${event.title}`}
                          className="group relative block w-full aspect-[16/10] overflow-hidden bg-[#FFFDF8] p-2 border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer text-left"
                        >
                          <div className="relative w-full h-full overflow-hidden bg-[#EFE6DA]">
                            <ArchivalImage
                              src={event.coverImageUrl}
                              alt={event.title}
                              skeletonTone="light"
                              className="w-full h-full"
                              imgClassName="archive-media-zoom"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#241610]/36 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                            />
                            <span
                              aria-hidden="true"
                              data-depth-overlay="true"
                              className="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                            >
                              Open memory
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#75B6E2]" />
                            </span>
                          </div>
                        </button>
                      </div>

                      {/* Archival Metadata Ledger */}
                      <div className="col-span-5 text-left">
                        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#3B85B8] mb-3">
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full bg-[#75B6E2]"
                          />
                          <span>{year}</span>
                          <span aria-hidden="true" className="text-[#C7B6A4]">
                            ·
                          </span>
                          <span className="text-[#846A5A] tabular-nums">
                            {String(idx + 1).padStart(2, '0')} / {String(journeyEvents.length).padStart(2, '0')}
                          </span>
                        </div>

                        <h3 className="font-serif text-3xl xl:text-[40px] font-normal text-[#241610] leading-[1.08] tracking-[-0.01em]">
                          {event.title}
                        </h3>

                        <p className="mt-3 font-mono text-xs text-[#846A5A] tabular-nums">
                          {formatEditorialDate(event.date)} ·{' '}
                          <span className="text-[#3B85B8]">{event.category}</span>
                        </p>

                        {locationLabel && (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#5C4538]">
                            <MapPin
                              className="w-3.5 h-3.5 text-[#3B85B8] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{locationLabel}</span>
                          </p>
                        )}

                        {summaryText && (
                          <p className="mt-3.5 text-sm text-[#5C4538] leading-relaxed line-clamp-2">
                            {summaryText}
                          </p>
                        )}

                        <div className="mt-6">
                          <button
                            type="button"
                            onPointerEnter={() => preloadEventAssets(event, 2)}
                            onClick={() => onOpenEvent(event)}
                            className="group/hist inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDF8] border border-[#DFD1C0] text-[#241610] text-xs font-medium hover:border-[#75B6E2] hover:text-[#3B85B8] transition-colors duration-200 cursor-pointer"
                          >
                            <span>View event</span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-[#3B85B8] transition-transform duration-200 group-hover/hist:translate-x-0.5 group-hover/hist:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </TiltedCard>
              </div>
            );
          })}
        </div>

        {/* Refined Chronological Progress Rail */}
        <div
          data-testid="memory-journey-progress"
          className="relative z-20 mt-4 pt-3 border-t border-[#DFD1C0]/80 flex items-center justify-between gap-6"
        >
          <div className="flex items-center gap-3 font-mono text-xs text-[#5C4538] tabular-nums shrink-0">
            <span className="text-[#241610] font-medium">
              {getEventYear(activeEvent.date)}
            </span>
            <span aria-hidden="true" className="text-[#C7B6A4]">
              ·
            </span>
            <span>
              {String(activeIndex + 1).padStart(2, '0')} / {String(journeyEvents.length).padStart(2, '0')}
            </span>
          </div>

          {/* Continuous Progress Track */}
          <div className="relative flex-1 h-[2px] bg-[#DFD1C0] rounded-full overflow-hidden">
            <div
              ref={progressBarRef}
              style={{ transformOrigin: '0% 50%', transform: 'scaleX(0)' }}
              className="absolute inset-0 bg-[#3B85B8]"
            />
          </div>

          {/* Interactive Milestone Jump Dots */}
          <div
            className="flex items-center gap-2 shrink-0"
            role="tablist"
            aria-label="Archive timeline milestones"
          >
            {journeyEvents.map((evt, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={evt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Jump to ${getEventYear(evt.date)}: ${evt.title}`}
                  onClick={() => scrollToMilestone(idx)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] tabular-nums transition-colors duration-200 cursor-pointer ${
                    isSelected
                      ? 'bg-[#241610] text-[#FAF6EE]'
                      : 'text-[#846A5A] hover:text-[#241610] hover:bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-[#75B6E2]' : 'bg-[#C7B6A4]'
                    }`}
                  />
                  <span>{getEventYear(evt.date)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
