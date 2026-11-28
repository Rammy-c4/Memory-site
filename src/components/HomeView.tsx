import { useRef, useState } from 'react';
import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { ArchiveEvent, CuratedCollection, MediaItem, PublicRoute } from '../types/archive';
import {
  formatEditorialDate,
  getEventYear,
  getHistoricalEvents,
} from '../utils/archiveLogic';
import { preloadEventAssets, preloadImage } from '../utils/imagePreload';
import { captureElementRect, type RectBox } from '../utils/motion';
import { ArchivalImage } from './ArchivalImage';
import { ArchiveShelfHero } from './ArchiveShelfHero';
import {
  LayeredCollectionCard,
  ScrollParallaxFrame,
} from './InteractiveDepth';
import {
  BlurText,
  ScrollStack,
  ScrollStackItem,
  TiltedCard,
} from './reactbits';
import { VideoCinemaCard } from './VideoCinemaCard';

interface HomeViewProps {
  events: ArchiveEvent[];
  collections: CuratedCollection[];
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
  collections,
  onNavigate,
  onOpenMedia,
}: HomeViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const recentEvents = events.filter((e) => !e.historical).slice(0, 4);
  const historicalEvents = getHistoricalEvents(events);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    collections[0]?.id ?? ''
  );

  const activeCollectionId =
    collections.some((c) => c.id === selectedCollectionId)
      ? selectedCollectionId
      : (collections[0]?.id ?? '');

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

  useGSAP(
    () => {
      ensureGsapPlugins();
      const root = rootRef.current;
      if (!root || getPrefersReducedMotion()) return;

      const revealGroups = root.querySelectorAll<HTMLElement>('[data-gsap-reveal-group]');
      revealGroups.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-gsap-reveal-item]');
        if (items.length === 0) return;

        gsap.set(items, { opacity: 0, y: 24, scale: 0.98 });
        ScrollTrigger.create({
          trigger: group,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(items, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: GSAP_DURATION.reveal,
              stagger: 0.075,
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
      {/* 1. RECENT-PHOTO FRAMED HERO GALLERY */}
      <ArchiveShelfHero
        events={events}
        onOpenEvent={(event) => onNavigate({ view: 'event', slug: event.slug })}
        onExploreAll={() => onNavigate({ view: 'explore' })}
      />

      {/* 2. RECENT EVENTS — 2-Column Alternating Editorial Grid */}
      <section aria-label="Recent Events" className="archive-container py-20 sm:py-24">
        <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DFD1C0]">
          <BlurText
            text="Recent Events"
            accentWord="Events"
            as="h2"
            className="font-serif text-4xl sm:text-[44px] font-normal tracking-[-0.01em] text-[#241610]"
          />
          <button
            type="button"
            onClick={() => onNavigate({ view: 'explore' })}
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4538] hover:text-[#241610] transition-colors cursor-pointer whitespace-nowrap"
          >
            View all
            <ArrowUpRight
              className="w-4 h-4 text-[#3B85B8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          data-gsap-reveal-group
          className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start"
        >
          {recentEvents.map((event, idx) => {
            const aspectClasses = [
              'aspect-[16/11]',
              'aspect-[4/5]',
              'aspect-[4/5]',
              'aspect-[16/11]',
            ];
            const aspectClass = aspectClasses[idx % aspectClasses.length];

            return (
              <article key={event.id} data-gsap-reveal-item>
                <TiltedCard intensity={0.85} sheenTone="cream" testId="event-tilt-card">
                  <button
                    type="button"
                    onPointerEnter={() => preloadEventAssets(event, 2)}
                    onFocus={() => preloadEventAssets(event, 2)}
                    onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                    className="group w-full text-left flex flex-col bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer"
                  >
                    <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#EFE6DA]`}>
                      <ScrollParallaxFrame travelPercent={4.5}>
                        <ArchivalImage
                          src={event.coverImageUrl}
                          alt={event.title}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          skeletonTone="light"
                          className="w-full h-full"
                          imgClassName="archive-media-zoom"
                        />
                      </ScrollParallaxFrame>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#241610]/36 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        data-depth-overlay="true"
                        className="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                      >
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#75B6E2]" />
                      </span>
                    </div>

                    <div className="px-6 py-5 flex items-baseline justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-serif text-2xl sm:text-[26px] font-normal text-[#241610] group-hover:text-[#3B85B8] transition-colors duration-200 leading-snug">
                          {event.title}
                        </h3>
                        <p className="mt-1.5 font-mono text-xs text-[#846A5A] tabular-nums">
                          {formatEditorialDate(event.date)} · {event.category}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#3B85B8] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </TiltedCard>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. EXPLORE EVENTS — Layered Archival Collections */}
      {collections.length > 0 && (
        <section
          id="collections"
          aria-label="Explore Events"
          className="bg-[#F2EAE0] border-y border-[#E3D6C6] py-20 sm:py-24 scroll-mt-20"
        >
          <div className="archive-container">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#DFD1C0]">
              <BlurText
                text="Explore Events"
                accentWord="Events"
                as="h2"
                className="font-serif text-4xl sm:text-[44px] font-normal tracking-[-0.01em] text-[#241610]"
              />

              <div className="flex flex-wrap items-center gap-4">
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFFDF8] border border-[#DFD1C0]"
                  role="tablist"
                  aria-label="Archive collections"
                >
                  {collections.map((collection) => {
                    const isSelected = activeCollectionId === collection.id;
                    return (
                      <button
                        key={collection.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedCollectionId(collection.id);
                          void preloadImage(collection.coverImageUrl);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#241610] text-[#FAF6EE]'
                            : 'text-[#5C4538] hover:text-[#241610]'
                        }`}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-[#75B6E2]"
                          />
                        )}
                        <span>{collection.title}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'explore' })}
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4538] hover:text-[#241610] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse archive
                  <ArrowUpRight
                    className="w-4 h-4 text-[#3B85B8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
              {collections.map((collection) => {
                const isSelected = activeCollectionId === collection.id;
                return (
                  <div
                    key={collection.id}
                    className={`transition-all duration-300 ${
                      isSelected ? 'lg:col-span-6' : 'lg:col-span-3'
                    }`}
                  >
                    <LayeredCollectionCard isSelected={isSelected}>
                      <TiltedCard intensity={0.72} sheenTone="cream">
                        <button
                          type="button"
                          onMouseEnter={() => {
                            setSelectedCollectionId(collection.id);
                            void preloadImage(collection.coverImageUrl);
                          }}
                          onClick={() =>
                            onNavigate({ view: 'explore', collectionId: collection.id })
                          }
                          className={`group w-full text-left flex flex-col bg-[#FFFDF8] border archive-card-surface cursor-pointer ${
                            isSelected
                              ? 'border-[#75B6E2]'
                              : 'border-[#DFD1C0] hover:border-[#75B6E2]'
                          }`}
                        >
                          <div
                            className={`relative w-full overflow-hidden bg-[#EFE6DA] ${
                              isSelected ? 'aspect-[16/10]' : 'aspect-[4/5]'
                            }`}
                          >
                            <ArchivalImage
                              src={collection.coverImageUrl}
                              alt={collection.title}
                              skeletonTone="light"
                              className="w-full h-full"
                              imgClassName="archive-media-zoom"
                            />
                          </div>
                          <div className="px-5 py-4.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <h3
                                className={`font-serif text-2xl font-normal leading-snug transition-colors ${
                                  isSelected
                                    ? 'text-[#3B85B8]'
                                    : 'text-[#241610] group-hover:text-[#3B85B8]'
                                }`}
                              >
                                {collection.title}
                              </h3>
                              <p className="mt-1 font-mono text-xs text-[#846A5A] tabular-nums">
                                {collection.eraLabel}
                              </p>
                            </div>
                            <span
                              aria-hidden="true"
                              className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                                isSelected ? 'bg-[#75B6E2]' : 'bg-[#D6C6B4]'
                              }`}
                            />
                          </div>
                        </button>
                      </TiltedCard>
                    </LayeredCollectionCard>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. PHOTO GALLERY — 3-Column Archival Photograph Grid */}
      {galleryPlates.length > 0 && (
        <section aria-label="Photo Gallery" className="archive-container py-20 sm:py-24">
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DFD1C0]">
            <BlurText
              text="Photo Gallery"
              accentWord="Gallery"
              as="h2"
              className="font-serif text-4xl sm:text-[44px] font-normal tracking-[-0.01em] text-[#241610]"
            />
            <span className="font-mono text-xs text-[#846A5A] tabular-nums">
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
                    onClick={(e) =>
                      onOpenMedia(
                        galleryMediaItems,
                        idx,
                        'Photo Gallery',
                        captureElementRect(e.currentTarget)
                      )
                    }
                    aria-label={`View ${media.title} in full screen`}
                    className="group relative block w-full aspect-[4/3] overflow-hidden text-left cursor-pointer border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface bg-[#EFE6DA]"
                  >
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
                      className="absolute inset-0 bg-gradient-to-t from-[#241610]/36 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      data-depth-overlay="true"
                      className="absolute bottom-3 right-3 px-3 py-1 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                    >
                      <Maximize2 className="w-3 h-3 text-[#75B6E2]" />
                      View
                    </span>
                  </button>
                </TiltedCard>
                <figcaption className="mt-3 flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-[#241610] leading-snug">
                    {media.title}
                  </p>
                  <button
                    type="button"
                    onPointerEnter={() => preloadEventAssets(event, 1)}
                    onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                    className="font-mono text-[11px] text-[#846A5A] hover:text-[#3B85B8] transition-colors cursor-pointer text-right shrink-0"
                  >
                    {event.title}
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 5. VIDEO HIGHLIGHTS — Rich Chocolate Darkroom Screening Section */}
      {videoHighlights.length > 0 && (
        <section
          aria-label="Video Highlights"
          className="bg-[#241610] text-[#FAF6EE] py-20 sm:py-24 border-t border-[#38231A]"
        >
          <div className="archive-container">
            <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#3D271D]">
              <BlurText
                text="Video Highlights"
                accentWord="Highlights"
                accentClassName="italic text-[#75B6E2]"
                as="h2"
                className="font-serif text-4xl sm:text-[44px] font-normal tracking-[-0.01em] text-[#FAF6EE]"
              />
              <span className="font-mono text-xs text-[#B8A191] tabular-nums">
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

      {/* 6. OUR HISTORY — Layered ScrollStack Archival Milestones */}
      {historicalEvents.length > 0 && (
        <section
          id="historical-memories"
          aria-label="Our History"
          className="bg-[#F2EAE0] text-[#241610] border-t border-[#E3D6C6] py-20 sm:py-24 scroll-mt-20"
        >
          <div className="archive-container">
            <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DFD1C0]">
              <BlurText
                text="Our History"
                accentWord="History"
                as="h2"
                className="font-serif text-4xl sm:text-[44px] font-normal tracking-[-0.01em] text-[#241610]"
              />
              <span className="font-mono text-xs text-[#846A5A] tabular-nums">
                1998 — 2012
              </span>
            </div>

            <ScrollStack className="mt-12">
              {historicalEvents.map((event, idx) => (
                <ScrollStackItem
                  key={event.id}
                  year={getEventYear(event.date)}
                  index={idx}
                  total={historicalEvents.length}
                  photoSlot={
                    <TiltedCard intensity={0.78} sheenTone="cream">
                      <button
                        type="button"
                        onPointerEnter={() => preloadEventAssets(event, 2)}
                        onFocus={() => preloadEventAssets(event, 2)}
                        onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                        aria-label={`Open event: ${event.title}`}
                        className="group relative block w-full aspect-[16/10] overflow-hidden bg-[#EFE6DA] p-2 bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer text-left"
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
                    </TiltedCard>
                  }
                  metaSlot={
                    <div>
                      <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[#241610] leading-tight">
                        {event.title}
                      </h3>
                      <p className="mt-2 font-mono text-xs text-[#846A5A] tabular-nums">
                        {formatEditorialDate(event.date)} · {event.venue}
                      </p>
                      <div className="mt-6">
                        <button
                          type="button"
                          onPointerEnter={() => preloadEventAssets(event, 2)}
                          onFocus={() => preloadEventAssets(event, 2)}
                          onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                          className="group/hist inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDF8] border border-[#DFD1C0] text-[#241610] text-xs font-medium hover:border-[#75B6E2] hover:text-[#3B85B8] transition-colors duration-200 cursor-pointer"
                        >
                          <span>View milestone</span>
                          <ArrowUpRight
                            className="w-3.5 h-3.5 text-[#3B85B8] transition-transform duration-200 group-hover/hist:translate-x-0.5 group-hover/hist:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  }
                />
              ))}
            </ScrollStack>
          </div>
        </section>
      )}
    </div>
  );
}
