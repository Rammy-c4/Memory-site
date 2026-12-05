import { useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from 'motion/react';
import type { ArchiveEvent } from '../types/archive';
import { formatEditorialDate, getEventYear } from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import {
  STORY_SCENE_ATMOSPHERES,
  computeStoryScenePose,
} from '../utils/cinematicScroll';
import {
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import { ArchivalImage } from './ArchivalImage';
import { LiquidHoverButton, LiquidHoverLink } from './LiquidHoverControl';
import contactSheetAsset from '../assets/images/archive_contact_sheet_loupe_1795971056025.jpg';
import filmSleeveAsset from '../assets/images/archive_film_negative_sleeve_1795971057215.jpg';
import exhibitionFolioAsset from '../assets/images/archive_exhibition_folio_1795971059085.jpg';
import rangefinderNotebookAsset from '../assets/images/archive_rangefinder_notebook_1795971059974.jpg';

interface ArchiveCinematicCurtainsProps {
  events: ArchiveEvent[];
  onOpenEvent: (event: ArchiveEvent) => void;
}

interface ArchivalPlateSpec {
  src: string;
  alt: string;
  label: string;
  catalogueCode: string;
  imgClassName?: string;
}

const ARCHIVAL_PLATES: ArchivalPlateSpec[] = [
  {
    src: contactSheetAsset,
    alt: 'Archival event photography contact sheet with brass magnifying loupe on linen',
    label: 'Contact Sheet & Loupe',
    catalogueCode: 'Plate 01 · Proofing Desk',
  },
  {
    src: filmSleeveAsset,
    alt: 'Curated 35mm monochrome archival negative sleeve with white curator gloves',
    label: '35mm Archival Negatives',
    catalogueCode: 'Plate 02 · Cold Storage',
  },
  {
    src: exhibitionFolioAsset,
    alt: 'Open linen-bound archival monograph resting on warm travertine stone',
    label: 'Exhibition Monograph',
    catalogueCode: 'Plate 03 · Reading Room',
    imgClassName: 'object-[50%_18%] scale-[1.28] origin-top',
  },
  {
    src: rangefinderNotebookAsset,
    alt: 'Classic rangefinder film camera resting beside a linen archival field notebook',
    label: 'Rangefinder & Field Notes',
    catalogueCode: 'Plate 04 · Field Record',
  },
  {
    src: contactSheetAsset,
    alt: 'Archival evening proof sheets arranged for exhibition selection',
    label: 'Archival Folio Index',
    catalogueCode: 'Plate 05 · Permanent Collection',
  },
];

function renderEditorialHeadline(title: string) {
  const parts = title.trim().split(/\s+/);
  if (parts.length <= 1) {
    return <span>{title}</span>;
  }
  const lead = parts.slice(0, -1).join(' ');
  const tail = parts[parts.length - 1];
  return (
    <>
      <span>{lead} </span>
      <em className="italic text-[#44749A] font-normal">{tail}</em>
    </>
  );
}

function resolveCompanionPhoto(
  event: ArchiveEvent,
  allSlides: ArchiveEvent[],
  slideIndex: number
): { url: string; alt: string; caption: string } {
  const extraPhoto = event.media.find(
    (item) => item.type === 'photo' && item.url && item.url !== event.coverImageUrl
  );
  if (extraPhoto) {
    return {
      url: extraPhoto.url,
      alt: extraPhoto.title || `${event.title} detail`,
      caption: extraPhoto.title || 'Archival Detail',
    };
  }
  const fallbackEvent = allSlides[(slideIndex + 1) % allSlides.length] ?? event;
  return {
    url: fallbackEvent.coverImageUrl,
    alt: fallbackEvent.title,
    caption: fallbackEvent.title,
  };
}

/**
 * Scene 3 — 5-Chapter Pinned Numbered Glassmorphic Scroll Story (inspired by 00:07–00:14 of the video):
 * - Oversized vertical masked rolling numbers (01 -> 02 -> 03 -> 04 -> 05) on the left.
 * - Dynamic per-scene warm ivory, deep chocolate & baby-blue atmospheric lighting shifts.
 * - Varied 3D perspective glass exhibition panels rising, tilting, and gliding into focus on the right
 *   with large prominent clickable photographs and layered floating glass companion detail cards.
 */
export function ArchiveCinematicCurtains({
  events,
  onOpenEvent,
}: ArchiveCinematicCurtainsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const numberRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const copyRefs = useRef<Array<HTMLDivElement | null>>([]);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const photoRefs = useRef<Array<HTMLDivElement | null>>([]);
  const detailRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const artifactRefs = useRef<Array<HTMLDivElement | null>>([]);
  const atmosphereRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const slides = useMemo(() => events.slice(0, 5), [events]);

  const jumpToChapter = (targetIndex: number) => {
    const st = scrollTriggerRef.current;
    if (!st || slides.length <= 1) return;
    const transitions = slides.length - 1;
    const totalUnits = transitions + 0.28;
    const targetProgress = Math.min(1, Math.max(0, (targetIndex + 0.14) / totalUnits));
    const scrollTarget = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: scrollTarget, behavior: 'smooth' });
  };

  useGSAP(
    () => {
      ensureGsapPlugins();
      const section = sectionRef.current;
      if (
        !section ||
        slides.length < 2 ||
        prefersReducedMotion ||
        getPrefersReducedMotion()
      ) {
        return;
      }

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        const renderProgress = (progress: number) => {
          let nextActive = 0;

          slides.forEach((_, idx) => {
            const pose = computeStoryScenePose(idx, slides.length, progress);
            if (pose.isActive) nextActive = idx;

            // Oversized vertical masked rolling chapter number (01 -> 02 -> 03 -> 04 -> 05)
            const numEl = numberRefs.current[idx];
            if (numEl) {
              numEl.style.transform = `translate3d(0, ${pose.numberRollYPercent.toFixed(1)}%, 0)`;
              numEl.style.opacity = pose.numberOpacity.toFixed(3);
            }

            // Editorial title & metadata copy (strictly non-overlapping)
            const copyEl = copyRefs.current[idx];
            if (copyEl) {
              copyEl.style.opacity = pose.copyOpacity.toFixed(3);
              copyEl.style.transform = `translate3d(0, ${pose.copyY.toFixed(1)}px, 0)`;
              copyEl.style.pointerEvents = pose.copyOpacity > 0.5 ? 'auto' : 'none';
            }

            // Right-stage 3D Glassmorphic Exhibition Panel (varied pattern per chapter)
            const panelEl = panelRefs.current[idx];
            if (panelEl) {
              panelEl.style.transform = `perspective(1350px) translate3d(${pose.panelX.toFixed(
                1
              )}px, ${pose.panelYPercent.toFixed(2)}%, 0) rotateX(${pose.panelRotateXDeg.toFixed(
                2
              )}deg) rotateY(${pose.panelRotateYDeg.toFixed(2)}deg) scale(${pose.panelScale.toFixed(
                4
              )})`;
              panelEl.style.opacity = pose.panelOpacity.toFixed(3);
              panelEl.style.pointerEvents = pose.isActive ? 'auto' : 'none';
              panelEl.style.zIndex = pose.isActive ? '24' : String(12 + idx);
            }

            // Internal photo parallax scale inside the glass exhibition panel
            const photoEl = photoRefs.current[idx];
            if (photoEl) {
              photoEl.style.transform = `translate3d(0, ${pose.photoParallaxY.toFixed(
                1
              )}px, 0) scale(${pose.photoScale.toFixed(4)})`;
            }

            // Faster-moving floating glass companion detail plate
            const detailEl = detailRefs.current[idx];
            if (detailEl) {
              detailEl.style.transform = `translate3d(${pose.detailCardX.toFixed(
                1
              )}px, ${pose.detailCardY.toFixed(1)}px, 0)`;
              detailEl.style.opacity = pose.detailCardOpacity.toFixed(3);
              detailEl.style.pointerEvents = pose.isActive ? 'auto' : 'none';
              detailEl.style.zIndex = pose.isActive ? '30' : String(16 + idx);
            }

            // Secondary studio archival plate floating opposite the detail plate
            const artifactEl = artifactRefs.current[idx];
            if (artifactEl) {
              artifactEl.style.transform = `translate3d(${(-pose.detailCardX * 0.7).toFixed(
                1
              )}px, ${(pose.detailCardY * 1.24).toFixed(1)}px, 0)`;
              artifactEl.style.opacity = pose.detailCardOpacity.toFixed(3);
            }

            // Per-scene atmospheric lighting crossfade
            const atmoEl = atmosphereRefs.current[idx];
            if (atmoEl) {
              atmoEl.style.opacity = pose.panelOpacity.toFixed(3);
            }
          });

          if (progressRef.current) {
            progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
          }

          if (nextActive !== activeIndexRef.current) {
            activeIndexRef.current = nextActive;
            setActiveIndex(nextActive);
          }
        };

        renderProgress(0);

        const proxy = { value: 0 };
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round((slides.length - 1 + 0.35) * window.innerHeight * 0.94)}`,
            pin: true,
            scrub: 0.76,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => renderProgress(self.progress),
          },
        });
        scrollTriggerRef.current = tl.scrollTrigger ?? null;
        tl.to(proxy, {
          value: 1,
          duration: 1,
          ease: 'none',
          onUpdate: () => renderProgress(proxy.value),
        });

        return () => {
          scrollTriggerRef.current = null;
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [slides, prefersReducedMotion] }
  );

  if (slides.length === 0) return null;

  return (
    <section
      id="chapter-curtains"
      ref={sectionRef}
      aria-label="Archive Scroll Story"
      data-testid="archive-cinematic-curtains"
      data-scroll-chapter="Archive Sequence"
      className={`walton-curtains-section relative text-[#241812] border-b border-[var(--ivory-divider)] overflow-hidden ${
        prefersReducedMotion ? 'is-reduced' : ''
      }`}
    >
      {/* Dynamic Per-Scene Atmospheric Illumination Layers (Warm Ivory, Chocolate Depth, Soft Baby Blue) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {slides.map((event, idx) => {
          const atmo = STORY_SCENE_ATMOSPHERES[idx % STORY_SCENE_ATMOSPHERES.length];
          return (
            <div
              key={`atmo-${event.id}`}
              ref={(el) => {
                atmosphereRefs.current[idx] = el;
              }}
              style={{
                opacity: idx === 0 ? 1 : 0,
                backgroundImage: `${atmo.primaryGlow}, ${atmo.secondaryGlow}`,
              }}
              className="absolute inset-0 will-change-[opacity]"
            />
          );
        })}
      </div>

      {/* Desktop Pinned 5-Chapter Numbered Glassmorphic Stage */}
      <div className="walton-curtains__desktop relative hidden md:flex flex-col justify-between h-[100svh] min-h-[700px] w-full overflow-hidden pt-22 pb-7">
        {/* Top Quiet Archival Index Bar */}
        <div className="archive-container relative z-30 flex items-center justify-between border-b border-[var(--ivory-divider)] pb-3.5">
          <div className="flex items-center gap-3 font-mono text-[13px] tracking-[0.12em] text-[#5B483D]">
            <span>02</span>
            <span aria-hidden="true">·</span>
            <span>Archive Sequence</span>
          </div>
          <span
            data-testid="highlight-reel-counter"
            aria-live="polite"
            className="font-mono text-sm tabular-nums text-[#44749A]"
          >
            {String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        {/* Center 12-Column Cinematic Stage: Oversized Rolling Number + Story Left / 3D Glass Stage Right */}
        <div className="archive-container relative z-20 flex-1 grid grid-cols-12 gap-8 lg:gap-12 items-center min-h-0">
          {/* Left Column: Monumental Rolling Scene Number + Swapping Editorial Story */}
          <div className="col-span-5 flex flex-col justify-center">
            {/* Vertical Masked Rolling Number Drum (01 -> 02 -> 03 -> 04 -> 05) */}
            <div
              aria-hidden="true"
              className="relative h-[clamp(5.2rem,9.2vw,8.6rem)] overflow-hidden select-none"
            >
              {slides.map((event, idx) => (
                <span
                  key={`num-${event.id}`}
                  ref={(el) => {
                    numberRefs.current[idx] = el;
                  }}
                  style={{
                    opacity: idx === 0 ? 1 : 0,
                    transform: idx === 0 ? 'translate3d(0, 0%, 0)' : 'translate3d(0, 112%, 0)',
                  }}
                  className="absolute inset-x-0 top-0 font-serif font-normal text-[clamp(5rem,9vw,8.4rem)] leading-[0.94] tracking-[-0.04em] tabular-nums text-[#241812] will-change-transform"
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              ))}
            </div>

            <div className="mt-2 h-px w-20 bg-gradient-to-r from-[#44749A] via-[#8BB5D8] to-transparent" />

            {/* Swapping Event Copy Container */}
            <div className="relative mt-5 h-[min(42vh,340px)]">
              {slides.map((event, idx) => {
                const plate = ARCHIVAL_PLATES[idx % ARCHIVAL_PLATES.length];
                return (
                  <div
                    key={`copy-${event.id}`}
                    ref={(el) => {
                      copyRefs.current[idx] = el;
                    }}
                    data-highlight-copy={idx}
                    style={{
                      opacity: idx === 0 ? 1 : 0,
                      pointerEvents: idx === 0 ? 'auto' : 'none',
                    }}
                    className="absolute inset-x-0 top-0 will-change-transform"
                  >
                    <p className="font-mono text-[13px] tracking-[0.09em] text-[#5B483D] tabular-nums">
                      {formatEditorialDate(event.date)}
                      {event.venue ? ` · ${event.venue}` : ''}
                      {` · ${event.category}`}
                    </p>

                    <h2 className="mt-3 font-serif text-4xl lg:text-[54px] font-normal leading-[1.03] tracking-[-0.02em] text-[#241812]">
                      {renderEditorialHeadline(event.title)}
                    </h2>

                    {event.description && (
                      <p className="mt-4 text-base lg:text-[17px] text-[#5B483D] leading-relaxed max-w-md line-clamp-3">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-5 pt-3.5 border-t border-[var(--ivory-divider)] max-w-md flex items-center justify-between gap-4">
                      <span className="font-mono text-xs tracking-[0.08em] text-[#7E6B5F]">
                        {plate.catalogueCode}
                      </span>
                      <span className="font-serif italic text-base text-[#5B483D]">
                        {plate.label}
                      </span>
                    </div>

                    <div className="mt-6">
                      <LiquidHoverLink
                        tone="blue"
                        magneticX={4.5}
                        magneticY={3}
                        href={`#/event/${event.slug}`}
                        onPointerEnter={() => preloadEventAssets(event, 2)}
                        onFocus={() => preloadEventAssets(event, 2)}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenEvent(event);
                        }}
                        className="group/open inline-flex items-center gap-3 pl-6 pr-2.5 py-2.5 rounded-full bg-[#241812] text-[#FAF6EE] text-[15px] font-medium whitespace-nowrap shadow-[0_16px_34px_-16px_rgba(36,24,18,0.58)]"
                      >
                        <span>Open Event</span>
                        <span className="w-8 h-8 rounded-full bg-[#FAF6EE]/14 text-[#C6DFF4] inline-flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] group-hover/open:translate-x-0.5 group-hover/open:-translate-y-0.5">
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </LiquidHoverLink>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: 3D Perspective Layered Glassmorphic Exhibition Stage */}
          <div
            data-testid="highlight-reel-collage-stage"
            className="col-span-7 relative h-[min(70vh,610px)]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {slides.map((event, idx) => {
              const plate = ARCHIVAL_PLATES[idx % ARCHIVAL_PLATES.length];
              const companion = resolveCompanionPhoto(event, slides, idx);
              const isChocolateGlass = idx % 2 === 1;
              const eventYear = getEventYear(event.date);

              return (
                <div
                  key={`stage-${event.id}`}
                  data-curtain-slide={idx}
                  className="absolute inset-0 pointer-events-none flex items-center justify-center"
                >
                  {/* Primary Sculptural Floating Glass Exhibition Panel */}
                  <div
                    ref={(el) => {
                      panelRefs.current[idx] = el;
                    }}
                    style={{
                      opacity: idx === 0 ? 1 : 0,
                      transform:
                        idx === 0
                          ? 'perspective(1350px) translate3d(0, 0%, 0)'
                          : 'perspective(1350px) translate3d(0, 58%, 0)',
                      pointerEvents: idx === 0 ? 'auto' : 'none',
                    }}
                    className={`relative w-[92%] max-w-[680px] rounded-[28px] p-3.5 lg:p-4 will-change-transform ${
                      isChocolateGlass
                        ? 'glass-chocolate-panel text-[#FAF6EE]'
                        : 'glass-ivory-panel text-[#241812]'
                    }`}
                  >
                    {/* Top Minimal Glass Exhibition Bar */}
                    <div
                      className={`px-2 pb-3 flex items-center justify-between gap-4 ${
                        idx % 2 === 0 ? 'xl:pr-[10.5rem]' : 'xl:pl-[10.5rem]'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs tracking-[0.1em] tabular-nums shrink-0 ${
                          isChocolateGlass ? 'text-[#C6DFF4]' : 'text-[#44749A]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} / {eventYear}
                      </span>
                      <span
                        className={`font-mono text-xs truncate ${
                          isChocolateGlass ? 'text-[#EDE6DB]/75' : 'text-[#5B483D]'
                        }`}
                      >
                        {event.venue || event.category}
                      </span>
                    </div>

                    {/* Prominent Clickable Archival Photograph Frame */}
                    <a
                      href={`#/event/${event.slug}`}
                      onPointerEnter={() => preloadEventAssets(event, 2)}
                      onFocus={() => preloadEventAssets(event, 2)}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenEvent(event);
                      }}
                      aria-label={`Open ${event.title}`}
                      data-highlight-focal={idx}
                      data-memory-cursor
                      className="group relative block aspect-[16/10] w-full rounded-[18px] overflow-hidden bg-[#2A1D16]"
                    >
                      <div
                        ref={(el) => {
                          photoRefs.current[idx] = el;
                        }}
                        className="w-full h-full will-change-transform"
                      >
                        <ArchivalImage
                          src={event.coverImageUrl}
                          alt={event.title}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          skeletonTone={isChocolateGlass ? 'dark' : 'light'}
                          className="w-full h-full"
                          imgClassName="object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#1D120D]/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3.5 right-3.5 px-4 py-1.5 rounded-full glass-chocolate-panel text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                      >
                        Explore Event
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#C6DFF4]" />
                      </span>
                    </a>

                    {/* Bottom Glass Exhibition Caption Row (clears floating companion glass card) */}
                    <div
                      className={`pt-3.5 px-2 flex items-baseline justify-between gap-4 ${
                        idx % 2 === 0
                          ? 'pl-[9.75rem] lg:pl-[11.25rem]'
                          : 'pr-[9.75rem] lg:pr-[11.25rem]'
                      }`}
                    >
                      <span
                        className={`font-serif text-xl truncate ${
                          isChocolateGlass ? 'text-[#FAF6EE]' : 'text-[#241812]'
                        }`}
                      >
                        {event.title}
                      </span>
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          isChocolateGlass ? 'text-[#D8CDC0]' : 'text-[#7E6B5F]'
                        }`}
                      >
                        {event.media.length} archive plates
                      </span>
                    </div>
                  </div>

                  {/* Layered Foreground Floating Glass Companion Photograph (Faster Depth Plane) */}
                  <a
                    ref={(el) => {
                      detailRefs.current[idx] = el;
                    }}
                    href={`#/event/${event.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenEvent(event);
                    }}
                    aria-label={`View detail from ${event.title}`}
                    data-memory-cursor
                    style={{
                      opacity: idx === 0 ? 1 : 0,
                      pointerEvents: idx === 0 ? 'auto' : 'none',
                    }}
                    className={`group absolute block w-[clamp(8.75rem,12.2vw,11rem)] rounded-[20px] p-2 glass-ivory-panel hover:border-white transition-[border-color] duration-300 will-change-transform ${
                      idx % 2 === 0
                        ? '-left-1 bottom-[3%]'
                        : '-right-1 bottom-[3%]'
                    }`}
                  >
                    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-[#DFD6CA]">
                      <ArchivalImage
                        src={companion.url}
                        alt={companion.alt}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        skeletonTone="light"
                        className="w-full h-full"
                        imgClassName="object-center transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </span>
                    <span className="mt-2 px-1 block font-mono text-xs text-[#5B483D] truncate">
                      {companion.caption}
                    </span>
                  </a>

                  {/* Floating Studio Archival Artifact Glass Card (Counter-Depth Plane) */}
                  <div
                    ref={(el) => {
                      artifactRefs.current[idx] = el;
                    }}
                    data-highlight-artifact={idx}
                    style={{ opacity: idx === 0 ? 1 : 0 }}
                    className={`pointer-events-none absolute hidden xl:block w-[10.25rem] rounded-[18px] p-2 glass-ivory-panel will-change-transform ${
                      idx % 2 === 0
                        ? '-right-1 top-[2%]'
                        : '-left-1 top-[2%]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[10px] bg-[#DFD6CA]">
                      <img
                        src={plate.src}
                        alt={plate.alt}
                        loading={idx < 2 ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${plate.imgClassName ?? ''}`}
                      />
                    </div>
                    <p className="mt-1.5 px-1 font-mono text-[11px] text-[#5B483D] truncate">
                      {plate.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Interactive Chapter Switchers & Scrub Rail */}
        <div className="archive-container relative z-30 flex items-center justify-between gap-6 pt-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Archive story chapters">
            {slides.map((event, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <LiquidHoverButton
                  key={`chapter-${event.id}`}
                  type="button"
                  tone={isCurrent ? 'blue' : 'ink'}
                  magneticX={3}
                  magneticY={2}
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Jump to chapter ${idx + 1}: ${event.title}`}
                  onClick={() => jumpToChapter(idx)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono text-[13px] tabular-nums cursor-pointer ${
                    isCurrent
                      ? 'text-[#FAF6EE] bg-[#241812]'
                      : 'text-[#5B483D] soft-ivory-pill'
                  }`}
                >
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                  {isCurrent && (
                    <span className="hidden lg:inline max-w-[170px] truncate font-sans text-[13px] text-[#FAF6EE]/90">
                      {event.title}
                    </span>
                  )}
                </LiquidHoverButton>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tracking-[0.12em] uppercase text-[#5B483D]">
              Scroll story
            </span>
            <span className="block w-36 h-[2px] rounded-full bg-[#241812]/14 overflow-hidden">
              <span
                ref={progressRef}
                style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
                className="block w-full h-full bg-[#44749A]"
              />
            </span>
          </div>
        </div>
      </div>

      {/* Mobile & Reduced-Motion Clean Natural-Scrolling Chapters */}
      <div className="walton-curtains__fallback md:hidden pt-16 pb-16 space-y-8 archive-container relative z-10">
        <div className="flex items-baseline justify-between gap-4 border-b border-[var(--ivory-divider)] pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.12em] uppercase text-[#5B483D]">
              02 · Archive Sequence
            </p>
            <h2 className="mt-1.5 font-serif text-[36px] font-normal text-[#241812] leading-[1.08]">
              Archive <em className="italic text-[#44749A]">Chapters</em>
            </h2>
          </div>
          <span className="font-mono text-[13px] text-[#44749A] tabular-nums">
            {slides.length} scenes
          </span>
        </div>

        <div className="space-y-8">
          {slides.map((event, idx) => (
            <article
              key={event.id}
              className={`rounded-[24px] p-3.5 ${
                idx % 2 === 1 ? 'glass-chocolate-panel text-[#FAF6EE]' : 'glass-ivory-panel text-[#241812]'
              }`}
            >
              <div className="px-1 pb-3 flex items-baseline justify-between gap-3">
                <span
                  className={`font-serif text-4xl leading-none tabular-nums ${
                    idx % 2 === 1 ? 'text-[#C6DFF4]' : 'text-[#44749A]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    idx % 2 === 1 ? 'text-[#D6CBBF]' : 'text-[#5B483D]'
                  }`}
                >
                  {formatEditorialDate(event.date)}
                </span>
              </div>

              <a
                href={`#/event/${event.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenEvent(event);
                }}
                className="block aspect-[16/10] w-full rounded-[15px] overflow-hidden bg-[#2A1D16]"
              >
                <ArchivalImage
                  src={event.coverImageUrl}
                  alt={event.title}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  skeletonTone={idx % 2 === 1 ? 'dark' : 'light'}
                  className="w-full h-full"
                />
              </a>

              <div className="pt-4 px-1.5 pb-1">
                <h3
                  className={`font-serif text-[28px] leading-snug ${
                    idx % 2 === 1 ? 'text-[#FAF6EE]' : 'text-[#241812]'
                  }`}
                >
                  {event.title}
                </h3>
                {event.description && (
                  <p
                    className={`mt-2 text-base leading-relaxed line-clamp-2 ${
                      idx % 2 === 1 ? 'text-[#E3D8CC]' : 'text-[#5B483D]'
                    }`}
                  >
                    {event.description}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span
                    className={`font-mono text-xs ${
                      idx % 2 === 1 ? 'text-[#C6DFF4]' : 'text-[#7E6B5F]'
                    }`}
                  >
                    {event.venue || event.category}
                  </span>
                  <a
                    href={`#/event/${event.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenEvent(event);
                    }}
                    className={`inline-flex items-center gap-1.5 text-[15px] font-medium transition-colors ${
                      idx % 2 === 1
                        ? 'text-[#FAF6EE] hover:text-[#C6DFF4]'
                        : 'text-[#241812] hover:text-[#44749A]'
                    }`}
                  >
                    Open Event
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
