import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Maximize2, Share2 } from 'lucide-react';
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
  buildEventShareUrl,
  formatEditorialDate,
} from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import { captureElementRect, type RectBox } from '../utils/motion';
import { ArchivalImage } from './ArchivalImage';
import { ScrollParallaxFrame } from './InteractiveDepth';
import { TiltedCard } from './reactbits';
import { VideoCinemaCard } from './VideoCinemaCard';

interface EventDetailViewProps {
  event: ArchiveEvent | undefined;
  relatedEvents: ArchiveEvent[];
  onNavigate: (route: PublicRoute) => void;
  onOpenMedia: (
    items: MediaItem[],
    index: number,
    eventTitle: string,
    sourceRect?: RectBox
  ) => void;
}

export function EventDetailView({
  event,
  relatedEvents,
  onNavigate,
  onOpenMedia,
}: EventDetailViewProps) {
  const [copied, setCopied] = useState(false);
  const [shareUrlVisible, setShareUrlVisible] = useState(false);
  const articleRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCopied(false);
    setShareUrlVisible(false);
  }, [event?.slug]);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const article = articleRef.current;
      if (!article || getPrefersReducedMotion()) return;

      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: article,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.2,
            },
          }
        );
      }

      const groups = article.querySelectorAll<HTMLElement>('[data-detail-reveal-group]');
      groups.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-detail-reveal-item]');
        if (items.length === 0) return;
        gsap.set(items, { opacity: 0, y: 22, scale: 0.98 });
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
              stagger: 0.07,
              ease: GSAP_EASE.editorial,
              clearProps: 'transform,opacity',
            });
          },
        });
      });
    },
    { scope: articleRef, dependencies: [event?.slug] }
  );

  if (!event) {
    return (
      <div className="pt-36 pb-28 max-w-xl mx-auto px-6 text-center">
        <h1 className="font-serif text-4xl text-[#241610]">Event not found.</h1>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'explore' })}
          className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#241610] text-[#FAF6EE] text-sm font-medium hover:bg-[#3B85B8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Archive
        </button>
      </div>
    );
  }

  const shareUrl = buildEventShareUrl(
    typeof window !== 'undefined' ? window.location.origin : '',
    typeof window !== 'undefined' ? window.location.pathname : '/',
    event.slug
  );

  const photos = event.media.filter((m) => m.type === 'photo');
  const videos = event.media.filter((m) => m.type === 'video');
  const locationLabel = [event.venue, event.location].filter(Boolean).join(', ');
  const briefDescription = event.description.trim();

  const handleCopyShareUrl = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2600);
        return;
      }
    } catch {
      // Fall through to inline share URL display
    }
    setShareUrlVisible(true);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  const openMediaItem = (targetId: string, sourceEl?: HTMLElement | null) => {
    const idx = event.media.findIndex((m) => m.id === targetId);
    onOpenMedia(
      event.media,
      idx >= 0 ? idx : 0,
      event.title,
      captureElementRect(sourceEl ?? null)
    );
  };

  return (
    <article ref={articleRef} className="pt-24 sm:pt-28 pb-24">
      {/* Subtle Baby-Blue Reading Progress Hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        style={{ transformOrigin: '0% 50%', transform: 'scaleX(0)' }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#75B6E2] z-50 pointer-events-none"
      />

      {/* Top Utility Row */}
      <div className="archive-container pb-5 border-b border-[#DFD1C0] flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'explore' })}
          className="group inline-flex items-center gap-2 text-xs font-medium text-[#5C4538] hover:text-[#241610] transition-colors cursor-pointer"
        >
          <ArrowLeft
            className="w-4 h-4 text-[#3B85B8] transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          Return to Archive
        </button>

        <button
          type="button"
          onClick={handleCopyShareUrl}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
            copied
              ? 'bg-[#241610] text-[#FAF6EE] border-[#241610]'
              : 'bg-[#FFFDF8] text-[#241610] border-[#DFD1C0] hover:border-[#75B6E2]'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#75B6E2]" aria-hidden="true" />
              Link copied
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-[#3B85B8]" aria-hidden="true" />
              Copy share link
            </>
          )}
        </button>
      </div>

      {shareUrlVisible && (
        <div className="archive-container pt-4">
          <div className="p-3.5 bg-[#F2EAE0] border border-[#DFD1C0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#5C4538]">Event URL</span>
            <code className="font-mono text-[#241610] break-all">{shareUrl}</code>
          </div>
        </div>
      )}

      {/* Event Header */}
      <header className="archive-container pt-10 sm:pt-12 pb-9">
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-normal leading-[1.04] tracking-[-0.01em] text-[#241610] max-w-4xl">
          {event.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-mono text-[#846A5A] tabular-nums">
          <span>{formatEditorialDate(event.date)}</span>
          {locationLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{locationLabel}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="text-[#3B85B8]">{event.category}</span>
        </div>

        {briefDescription && (
          <p className="mt-5 text-[15px] text-[#5C4538] leading-relaxed max-w-2xl">
            {briefDescription}
          </p>
        )}
      </header>

      {/* Cover Photograph */}
      <div className="archive-container">
        <TiltedCard intensity={0.45} sheenTone="dark">
          <button
            type="button"
            data-media-id={event.media[0]?.id}
            onClick={(e) =>
              onOpenMedia(event.media, 0, event.title, captureElementRect(e.currentTarget))
            }
            aria-label={`View cover photograph of ${event.title} in full screen`}
            className="group relative block w-full aspect-[16/9] max-h-[78vh] overflow-hidden cursor-pointer text-left border border-[#DFD1C0] hover:border-[#75B6E2] bg-[#241610] transition-colors duration-250"
          >
            <ScrollParallaxFrame travelPercent={5.5}>
              <ArchivalImage
                src={event.coverImageUrl}
                alt={event.title}
                loading="eager"
                fetchPriority="high"
                skeletonTone="dark"
                className="w-full h-full"
                imgClassName="archive-media-zoom"
              />
            </ScrollParallaxFrame>
            <span
              data-depth-overlay="true"
              className="absolute bottom-4 right-4 px-4 py-2 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-2 group-hover:bg-[#75B6E2] group-hover:text-[#1D120D] transition-colors duration-200 pointer-events-none"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              Full screen
            </span>
          </button>
        </TiltedCard>
      </div>

      {/* Photographs */}
      {photos.length > 0 && (
        <section aria-label="Photographs" className="archive-container pt-18 sm:pt-22">
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DFD1C0]">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#241610]">
              Photographs
            </h2>
            <span className="font-mono text-xs text-[#846A5A] tabular-nums">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>

          <div
            data-detail-reveal-group
            className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start"
          >
            {photos.map((photo, idx) => {
              const aspectClass =
                photo.aspectRatio === '3:4' ? 'aspect-[4/5]' : 'aspect-[16/10]';

              return (
                <figure key={photo.id} data-detail-reveal-item>
                  <TiltedCard intensity={0.82} sheenTone="cream">
                    <button
                      type="button"
                      data-media-id={photo.id}
                      onClick={(e) => openMediaItem(photo.id, e.currentTarget)}
                      aria-label={`Open photograph: ${photo.title}`}
                      className="group relative block w-full overflow-hidden text-left cursor-pointer border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface bg-[#EFE6DA]"
                    >
                      <ScrollParallaxFrame
                        travelPercent={3.5}
                        className={aspectClass}
                      >
                        <ArchivalImage
                          src={photo.url}
                          alt={photo.title}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          skeletonTone="light"
                          className="w-full h-full"
                          imgClassName="archive-media-zoom"
                        />
                      </ScrollParallaxFrame>
                      <span
                        aria-hidden="true"
                        data-depth-overlay="true"
                        className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                      >
                        <Maximize2 className="w-3 h-3 text-[#75B6E2]" />
                        View
                      </span>
                    </button>
                  </TiltedCard>
                  <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-xs text-[#846A5A]">
                    <span className="text-sm font-medium text-[#241610]">{photo.title}</span>
                    <span className="font-mono shrink-0">{photo.credit}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {/* Videos — Chocolate Darkroom Screening Section */}
      {videos.length > 0 && (
        <section
          aria-label="Videos"
          className="mt-22 bg-[#241610] text-[#FAF6EE] py-18 sm:py-22 border-y border-[#38231A]"
        >
          <div className="archive-container">
            <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#3D271D]">
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#FAF6EE]">
                Video <span className="italic text-[#75B6E2]">Highlights</span>
              </h2>
              <span className="font-mono text-xs text-[#B8A191] tabular-nums">
                {videos.length} {videos.length === 1 ? 'video' : 'videos'}
              </span>
            </div>

            <div
              data-detail-reveal-group
              className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10"
            >
              {videos.map((video) => (
                <article key={video.id} data-detail-reveal-item>
                  <VideoCinemaCard
                    media={video}
                    onOpen={(rect) => {
                      const foundIdx = event.media.findIndex((m) => m.id === video.id);
                      onOpenMedia(event.media, foundIdx >= 0 ? foundIdx : 0, event.title, rect);
                    }}
                  />
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related Events */}
      {relatedEvents.length > 0 && (
        <section className="archive-container pt-20 sm:pt-24">
          <div className="pb-6 border-b border-[#DFD1C0] flex items-end justify-between">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#241610]">
              More <span className="italic text-[#3B85B8]">Events</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="text-xs font-medium text-[#5C4538] hover:text-[#241610] underline cursor-pointer"
            >
              View all
            </button>
          </div>

          <div
            data-detail-reveal-group
            className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8"
          >
            {relatedEvents.map((rel) => (
              <article key={rel.id} data-detail-reveal-item>
                <TiltedCard intensity={0.82} sheenTone="cream">
                  <button
                    type="button"
                    onPointerEnter={() => preloadEventAssets(rel, 2)}
                    onFocus={() => preloadEventAssets(rel, 2)}
                    onClick={() => onNavigate({ view: 'event', slug: rel.slug })}
                    className="group w-full text-left flex flex-col bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer"
                  >
                    <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#EFE6DA]">
                      <ArchivalImage
                        src={rel.coverImageUrl}
                        alt={rel.title}
                        skeletonTone="light"
                        className="w-full h-full"
                        imgClassName="archive-media-zoom"
                      />
                    </div>
                    <div className="px-5 py-4.5 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-serif text-xl font-normal text-[#241610] group-hover:text-[#3B85B8] transition-colors">
                          {rel.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-[#846A5A] tabular-nums">
                          {formatEditorialDate(rel.date)} · {rel.category}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#3B85B8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </TiltedCard>
              </article>
            ))}
          </div>

          <div className="mt-14 pt-8 border-t border-[#DFD1C0] flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#241610] text-[#FAF6EE] text-xs font-medium hover:bg-[#3B85B8] transition-colors duration-200 cursor-pointer"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              Return to Archive
            </button>
          </div>
        </section>
      )}
    </article>
  );
}
