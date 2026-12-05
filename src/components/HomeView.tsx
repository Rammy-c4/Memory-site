import { useMemo, useRef } from 'react';
import { ArrowUpRight, MapPin, Maximize2 } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { ArchiveEvent, MediaItem, PublicRoute } from '../types/archive';
import {
  formatEditorialDate,
} from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import { captureElementRect, type RectBox } from '../utils/motion';
import { AmbientParticlesCanvas } from './AmbientParticlesCanvas';
import { ArchivalImage } from './ArchivalImage';
import { ArchiveShelfHero } from './ArchiveShelfHero';
import { ArchiveCircularTrail } from './ArchiveCircularTrail';
import { ArchiveCinematicCurtains } from './ArchiveCinematicCurtains';
import { ScrollChapterRail, type ScrollChapterItem } from './ScrollChapterRail';
import { ScrollParallaxFrame } from './InteractiveDepth';
import {
  BlurText,
  TiltedCard,
} from './reactbits';
import { VideoCinemaCard } from './VideoCinemaCard';

interface HomeViewProps {
  events: ArchiveEvent[];
  onNavigate: (route: PublicRoute) => void;
  onOpenMedia: (
    items: MediaItem[],
    index: number,
    eventTitle: string,
    sourceRect?: RectBox
  ) => void;
}

export function HomeView({
  events,
  onNavigate,
  onOpenMedia,
}: HomeViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const recentEvents = useMemo(
    () => events.filter((e) => !e.historical).slice(0, 3),
    [events]
  );
  const corridorEvents = useMemo(() => {
    const modern = events.filter((event) => !event.historical);
    const pool = modern.length >= 5 ? modern : events;
    return pool.slice(0, 5);
  }, [events]);

  // Deduplicated photo gallery plates from published events
  const galleryPlates = events
    .flatMap((event) =>
      event.media
        .filter((item) => item.type === 'photo')
        .map((media) => ({ media, event }))
    )
    .filter((entry, idx, arr) => arr.findIndex((x) => x.media.url === entry.media.url) === idx)
    .slice(0, 6);

  const galleryMediaItems = galleryPlates.map((p) => p.media);

  // Video highlights across published events
  const videoHighlights = events
    .flatMap((event) =>
      event.media
        .filter((item) => item.type === 'video')
        .map((media) => ({ media, event }))
    )
    .slice(0, 4);

  const videoMediaItems = videoHighlights.map((v) => v.media);

  const homepageChapters = useMemo<ScrollChapterItem[]>(() => {
    const items: ScrollChapterItem[] = [
      { id: 'chapter-featured', label: 'Featured' },
      { id: 'chapter-orbit', label: 'Through the Archive' },
      { id: 'chapter-curtains', label: 'Archive Sequence' },
      { id: 'chapter-recent', label: 'Recent Events' },
    ];
    if (galleryPlates.length > 0) {
      items.push({ id: 'chapter-gallery', label: 'Photo Gallery' });
    }
    if (videoHighlights.length > 0) {
      items.push({ id: 'chapter-videos', label: 'Video Highlights' });
    }
    return items;
  }, [galleryPlates.length, videoHighlights.length]);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const root = rootRef.current;
      if (!root || getPrefersReducedMotion()) return;

      const revealGroups = root.querySelectorAll<HTMLElement>('[data-gsap-reveal-group]');
      revealGroups.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-gsap-reveal-item]');
        if (items.length === 0) return;

        gsap.set(items, {
          opacity: 0,
          y: 28,
          z: -24,
          rotationX: 4.5,
          scale: 0.985,
          transformPerspective: 1100,
          transformOrigin: '50% 0%',
        });
        ScrollTrigger.create({
          trigger: group,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(items, {
              opacity: 1,
              y: 0,
              z: 0,
              rotationX: 0,
              scale: 1,
              duration: GSAP_DURATION.reveal,
              stagger: 0.085,
              ease: GSAP_EASE.editorial,
              clearProps: 'transform,opacity',
            });
          },
        });
      });
    },
    { scope: rootRef, dependencies: [events.length] }
  );

  return (
    <div ref={rootRef}>
      {/* 1. 3D ARCHIVE INSTALLATION HERO */}
      <div id="chapter-featured">
        <ArchiveShelfHero
          events={events}
          onOpenEvent={(event) => onNavigate({ view: 'event', slug: event.slug })}
          onExploreAll={() => onNavigate({ view: 'explore' })}
        />
      </div>

      {/* 2. PINNED LUMINOUS WAVE CHRONICLE */}
      <ArchiveCircularTrail
        events={events}
        onOpenEvent={(event) => onNavigate({ view: 'event', slug: event.slug })}
      />

      {/* 3. PINNED 5-CHAPTER NUMBERED GLASSMORPHIC SCROLL STORY */}
      <ArchiveCinematicCurtains
        events={corridorEvents}
        onOpenEvent={(event) => onNavigate({ view: 'event', slug: event.slug })}
      />

      {/* 4. RECENT EVENTS — Architectural 3-Column Glassmorphic Triptych */}
      <section
        id="chapter-recent"
        aria-label="Recent Events"
        className="relative py-24 sm:py-28 overflow-x-clip"
        style={{
          background:
            'radial-gradient(64% 52% at 15% 18%, rgba(164, 200, 232, 0.2), transparent 64%), radial-gradient(60% 48% at 86% 84%, rgba(74, 49, 36, 0.085), transparent 62%), linear-gradient(180deg, #F4EFE6 0%, #FBF8F2 55%, #F2ECE1 100%)',
        }}
      >
        <div className="archive-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-7 border-b border-[var(--ivory-divider)]">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#44749A]">
                Curated Highlights
              </p>
              <BlurText
                text="Recent Events"
                accentWord="Events"
                as="h2"
                className="mt-2 font-serif text-4xl sm:text-[52px] font-normal tracking-[-0.02em] text-[#241812]"
              />
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="boite-nav-row group glass-ivory-panel self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[15px] font-medium text-[#241812] hover:text-[#44749A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="boite-nav-glide gap-2">
                <span>View all events</span>
                <ArrowUpRight
                  className="w-4 h-4 text-[#44749A] transition-transform duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          </div>

          <div
            data-gsap-reveal-group
            className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8 items-stretch"
          >
            {recentEvents.map((event, idx) => {
              const isChocolateGlass = idx === 1;
              const panelNumber = String(idx + 1).padStart(2, '0');

              return (
                <article key={event.id} data-gsap-reveal-item className="flex">
                  <TiltedCard
                    intensity={0.78}
                    sheenTone={isChocolateGlass ? 'dark' : 'cream'}
                    testId="event-tilt-card"
                    className="w-full flex"
                  >
                    <button
                      type="button"
                      data-memory-cursor
                      onPointerEnter={() => preloadEventAssets(event, 2)}
                      onFocus={() => preloadEventAssets(event, 2)}
                      onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                      className={`group w-full h-full text-left flex flex-col justify-between p-4 sm:p-5 rounded-[30px] overflow-hidden cursor-pointer transition-all duration-500 ${
                        isChocolateGlass
                          ? 'glass-chocolate-panel text-[#FAF6EE] hover:border-[#C6DFF4]/40'
                          : 'glass-ivory-panel text-[#241812] hover:border-white'
                      }`}
                    >
                      <div>
                        {/* Architectural Index & Category Header */}
                        <div className="flex items-baseline justify-between gap-3 px-1 pb-4">
                          <span
                            className={`font-serif text-[32px] leading-none tracking-[-0.03em] tabular-nums ${
                              isChocolateGlass ? 'text-[#C6DFF4]' : 'text-[#44749A]'
                            }`}
                          >
                            {panelNumber}
                          </span>
                          <span
                            className={`font-mono text-xs uppercase tracking-[0.14em] tabular-nums ${
                              isChocolateGlass ? 'text-[#E3D7C7]/78' : 'text-[#5B483D]'
                            }`}
                          >
                            {event.category} · {event.date.slice(0, 4)}
                          </span>
                        </div>

                        {/* Tall Architectural Photograph Plate */}
                        <div
                          className={`relative w-full aspect-[4/5] rounded-[20px] overflow-hidden ${
                            isChocolateGlass ? 'bg-[#1D130E]' : 'bg-[#E2D9CB]'
                          }`}
                        >
                          <ScrollParallaxFrame travelPercent={4.5}>
                            <ArchivalImage
                              src={event.coverImageUrl}
                              alt={event.title}
                              loading={idx < 2 ? 'eager' : 'lazy'}
                              skeletonTone={isChocolateGlass ? 'dark' : 'light'}
                              className="w-full h-full"
                              imgClassName="archive-media-zoom"
                            />
                          </ScrollParallaxFrame>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#1E140F]/72 via-[#1E140F]/14 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                          />
                          {(event.venue || event.location) && (
                            <div
                              aria-hidden="true"
                              data-depth-overlay="true"
                              className="hidden sm:flex flex-col gap-0.5 absolute bottom-3.5 left-3.5 right-3.5 px-3.5 py-2.5 rounded-2xl liquid-glass-dark text-[#FAF6EE] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                            >
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.1em] text-[#C6DFF4] truncate">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                {[event.venue, event.location].filter(Boolean).join(', ')}
                              </span>
                              {event.coverImageCaption && (
                                <span className="text-[13px] text-[#FAF6EE]/90 line-clamp-1">
                                  {event.coverImageCaption}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Clean Unboxed Editorial Metadata */}
                      <div className="px-1 pt-5 pb-1 flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <h3
                            className={`boite-nav-glide-sm font-serif text-[26px] sm:text-[29px] font-normal leading-[1.12] tracking-[-0.015em] transition-colors ${
                              isChocolateGlass
                                ? 'text-[#FAF6EE] group-hover:text-[#C6DFF4]'
                                : 'text-[#241812] group-hover:text-[#44749A]'
                            }`}
                          >
                            {event.title}
                          </h3>
                          <p
                            className={`mt-2 font-mono text-[13px] tabular-nums ${
                              isChocolateGlass ? 'text-[#DFD4C5]/80' : 'text-[#5B483D]'
                            }`}
                          >
                            {formatEditorialDate(event.date)}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 border transition-all duration-400 ${
                            isChocolateGlass
                              ? 'border-[#C6DFF4]/28 text-[#C6DFF4] group-hover:bg-[#FAF6EE] group-hover:text-[#241812] group-hover:border-[#FAF6EE]'
                              : 'border-[#241812]/16 text-[#241812] group-hover:bg-[#241812] group-hover:text-[#FAF6EE] group-hover:border-[#241812]'
                          }`}
                        >
                          <ArrowUpRight className="w-4 h-4 transition-transform duration-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </button>
                  </TiltedCard>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. PHOTO GALLERY — 3-Column Archival Photograph Grid */}
      {galleryPlates.length > 0 && (
        <section
          id="chapter-gallery"
          aria-label="Photo Gallery"
          className="archive-container py-20 sm:py-24"
        >
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[var(--ivory-divider)]">
            <BlurText
              text="Photo Gallery"
              accentWord="Gallery"
              as="h2"
              className="font-serif text-4xl sm:text-[48px] font-normal tracking-[-0.015em] text-[#241812]"
            />
            <span className="font-mono text-[13px] sm:text-sm text-[#5B483D] tabular-nums">
              {galleryPlates.length} photographs
            </span>
          </div>

          <div
            data-gsap-reveal-group
            className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 items-start"
          >
            {galleryPlates.map(({ media, event }, idx) => (
              <figure key={media.id} data-gsap-reveal-item>
                <TiltedCard intensity={0.85} sheenTone="cream" testId="gallery-tilt-card">
                  <button
                    type="button"
                    data-media-id={media.id}
                    data-memory-cursor
                    onClick={(e) =>
                      onOpenMedia(
                        galleryMediaItems,
                        idx,
                        'Photo Gallery',
                        captureElementRect(e.currentTarget)
                      )
                    }
                    aria-label={`View ${media.title} in full screen`}
                    className="group block w-full p-2.5 overflow-hidden text-left cursor-pointer rounded-[24px] glass-ivory-panel hover:border-white"
                  >
                    <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden bg-[#E2D9CB]">
                      <ScrollParallaxFrame travelPercent={3.5}>
                        <ArchivalImage
                          src={media.url}
                          alt={media.title}
                          skeletonTone="light"
                          className="w-full h-full"
                          imgClassName="archive-media-zoom"
                        />
                      </ScrollParallaxFrame>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#1E140F]/52 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        data-depth-overlay="true"
                        className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full liquid-glass-dark text-[#FAF6EE] text-[13px] font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-[#C6DFF4]" />
                        View
                      </span>
                    </div>
                  </button>
                </TiltedCard>
                <figcaption className="mt-3.5 px-1.5 flex items-baseline justify-between gap-3">
                  <p className="text-base font-medium text-[#241812] leading-snug">
                    {media.title}
                  </p>
                  <button
                    type="button"
                    onPointerEnter={() => preloadEventAssets(event, 1)}
                    onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                    className="font-mono text-[13px] text-[#5B483D] hover:text-[#44749A] transition-colors cursor-pointer text-right shrink-0"
                  >
                    {event.title}
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 6. VIDEO HIGHLIGHTS — Deep Espresso Chocolate Screening Room */}
      {videoHighlights.length > 0 && (
        <section
          id="chapter-videos"
          aria-label="Video Highlights"
          className="relative bg-[#1E140F] text-[#FAF6EE] py-20 sm:py-24 border-t border-[#C6DFF4]/12 overflow-x-clip"
          style={{
            backgroundImage:
              'radial-gradient(62% 52% at 16% 12%, rgba(164, 200, 232, 0.14), transparent 64%), radial-gradient(56% 48% at 86% 88%, rgba(122, 86, 66, 0.2), transparent 62%)',
          }}
        >
          <AmbientParticlesCanvas
            accentCategory="Performance"
            tone="dark"
            className="absolute inset-0 w-full h-full z-0"
          />
          <div className="archive-container relative z-10">
            <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#FAF6EE]/12">
              <BlurText
                text="Video Highlights"
                accentWord="Highlights"
                accentClassName="italic text-[#C6DFF4]"
                as="h2"
                className="font-serif text-4xl sm:text-[48px] font-normal tracking-[-0.015em] text-[#FAF6EE]"
              />
              <span className="font-mono text-[13px] sm:text-sm text-[#D7C9B8] tabular-nums">
                {videoHighlights.length} videos
              </span>
            </div>

            <div
              data-gsap-reveal-group
              className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
            >
              {videoHighlights.map(({ media, event }, idx) => {
                const spanClasses = [
                  'lg:col-span-7',
                  'lg:col-span-5',
                  'lg:col-span-5',
                  'lg:col-span-7',
                ];

                return (
                  <article
                    key={media.id}
                    data-gsap-reveal-item
                    className={spanClasses[idx % spanClasses.length]}
                  >
                    <VideoCinemaCard
                      media={media}
                      eventTitle={event.title}
                      onOpen={(rect) =>
                        onOpenMedia(videoMediaItems, idx, 'Video Highlights', rect)
                      }
                      onOpenEvent={() => onNavigate({ view: 'event', slug: event.slug })}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <ScrollChapterRail chapters={homepageChapters} />
    </div>
  );
}
