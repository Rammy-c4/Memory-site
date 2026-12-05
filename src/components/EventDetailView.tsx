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
import { LiquidHoverButton } from './LiquidHoverControl';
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
        <h1 className="font-serif text-4xl text-[#2B2A28]">Event not found.</h1>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'explore' })}
          className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#242E38] text-[#F5F2EC] text-sm font-medium hover:bg-[#4A7497] transition-colors cursor-pointer"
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
      {/* Subtle Horizon-Sky Reading Progress Hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        style={{ transformOrigin: '0% 50%', transform: 'scaleX(0)' }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#8CB2D4] z-50 pointer-events-none"
      />

      {/* Top Utility Row — Frosted Glass Utility Bar */}
      <div className="archive-container">
        <div className="px-4 sm:px-5 py-3 rounded-[22px] soft-frosted-panel flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'explore' })}
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#595550] hover:text-[#2B2A28] transition-colors cursor-pointer"
          >
            <ArrowLeft
              className="w-4 h-4 text-[#4A7497] transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            Return to Archive
          </button>

          <LiquidHoverButton
            type="button"
            tone={copied ? 'blue' : 'ink'}
            magneticX={3.5}
            magneticY={2}
            onClick={handleCopyShareUrl}
            className={`inline-flex items-center gap-2 px-4.5 py-2 rounded-full text-sm font-medium cursor-pointer whitespace-nowrap ${
              copied
                ? 'bg-[#242E38] text-[#F5F2EC] border border-[#242E38]'
                : 'soft-ivory-pill text-[#2B2A28]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#9BC0E0]" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#4A7497]" aria-hidden="true" />
                <span>Copy share link</span>
              </>
            )}
          </LiquidHoverButton>
        </div>
      </div>

      {shareUrlVisible && (
        <div className="archive-container pt-4">
          <div className="p-3.5 rounded-2xl soft-frosted-panel flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#7A746D]">Event URL</span>
            <code className="font-mono text-[#2B2A28] break-all">{shareUrl}</code>
          </div>
        </div>
      )}

      {/* Event Header */}
      <header className="archive-container pt-10 sm:pt-12 pb-9">
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[62px] font-normal leading-[1.04] tracking-[-0.015em] text-[#2B2A28] max-w-4xl">
          {event.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-[15px] font-mono text-[#595550] tabular-nums">
          <span>{formatEditorialDate(event.date)}</span>
          {locationLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{locationLabel}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="text-[#4A7497]">{event.category}</span>
        </div>

        {briefDescription && (
          <p className="mt-5 text-base sm:text-[17px] text-[#595550] leading-relaxed max-w-2xl">
            {briefDescription}
          </p>
        )}
      </header>

      {/* Cover Photograph in Thick Frosted Glass Architectural Mat */}
      <div className="archive-container">
        <TiltedCard intensity={0.45} sheenTone="cream">
          <div className="p-2.5 sm:p-3.5 soft-ivory-mat rounded-[28px]">
            <button
              type="button"
              data-media-id={event.media[0]?.id}
              data-memory-cursor
              onClick={(e) =>
                onOpenMedia(event.media, 0, event.title, captureElementRect(e.currentTarget))
              }
              aria-label={`View cover photograph of ${event.title} in full screen`}
              className="group relative block w-full aspect-[16/9] max-h-[78vh] rounded-[18px] overflow-hidden cursor-pointer text-left bg-[#DFD6CA] transition-colors duration-250"
            >
              <ScrollParallaxFrame travelPercent={5.5}>
                <ArchivalImage
                  src={event.coverImageUrl}
                  alt={event.title}
                  loading="eager"
                  fetchPriority="high"
                  skeletonTone="light"
                  className="w-full h-full"
                  imgClassName="archive-media-zoom"
                />
              </ScrollParallaxFrame>
              <span
                data-depth-overlay="true"
                className="absolute bottom-4 right-4 px-4.5 py-2 rounded-full liquid-glass-dark text-[#F5F2EC] text-[13px] font-medium inline-flex items-center gap-2 group-hover:bg-[#9BC0E0] group-hover:text-[#1B232C] transition-colors duration-200 pointer-events-none"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                Full screen
              </span>
            </button>
          </div>
        </TiltedCard>
      </div>

      {/* Photographs */}
      {photos.length > 0 && (
        <section aria-label="Photographs" className="archive-container pt-18 sm:pt-22">
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[var(--ivory-divider)]">
            <h2 className="font-serif text-4xl sm:text-[44px] font-normal text-[#2B2A28]">
              Photographs
            </h2>
            <span className="font-mono text-[13px] sm:text-sm text-[#595550] tabular-nums">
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
                      data-memory-cursor
                      onClick={(e) => openMediaItem(photo.id, e.currentTarget)}
                      aria-label={`Open photograph: ${photo.title}`}
                      className="group relative block w-full p-2.5 rounded-[22px] overflow-hidden text-left cursor-pointer border border-[var(--ivory-border)] hover:border-white archive-card-surface"
                    >
                      <div className="relative w-full rounded-[14px] overflow-hidden bg-[#DFD6CA]">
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
                          className="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full liquid-glass-dark text-[#F5F2EC] text-[13px] font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                        >
                          <Maximize2 className="w-3.5 h-3.5 text-[#B9D4EC]" />
                          View
                        </span>
                      </div>
                    </button>
                  </TiltedCard>
                  <figcaption className="mt-3.5 px-1.5 flex items-baseline justify-between gap-4 text-[13px] text-[#595550]">
                    <span className="text-base font-medium text-[#2B2A28]">{photo.title}</span>
                    <span className="font-mono shrink-0">{photo.credit}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {/* Videos — Twilight Slate Screening Section */}
      {videos.length > 0 && (
        <section
          aria-label="Videos"
          className="mt-22 bg-[#1B232C] text-[#F5F2EC] py-18 sm:py-22 border-y border-[#DCE8F4]/12"
        >
          <div className="archive-container">
            <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DCE8F4]/12">
              <h2 className="font-serif text-4xl sm:text-[44px] font-normal text-[#F5F2EC]">
                Video <span className="italic text-[#B9D4EC]">Highlights</span>
              </h2>
              <span className="font-mono text-[13px] sm:text-sm text-[#AEBCC9] tabular-nums">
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
          <div className="pb-6 border-b border-[var(--ivory-divider)] flex items-end justify-between">
            <h2 className="font-serif text-4xl sm:text-[44px] font-normal text-[#2B2A28]">
              More <span className="italic text-[#4A7497]">Events</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="text-sm font-medium text-[#595550] hover:text-[#4A7497] underline cursor-pointer"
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
                    data-memory-cursor
                    onPointerEnter={() => preloadEventAssets(rel, 2)}
                    onFocus={() => preloadEventAssets(rel, 2)}
                    onClick={() => onNavigate({ view: 'event', slug: rel.slug })}
                    className="group w-full text-left flex flex-col p-2 rounded-[20px] overflow-hidden border border-[var(--ivory-border)] hover:border-white archive-card-surface cursor-pointer"
                  >
                    <div className="relative w-full aspect-[4/3] rounded-[13px] overflow-hidden bg-[#DFD6CA]">
                      <ArchivalImage
                        src={rel.coverImageUrl}
                        alt={rel.title}
                        skeletonTone="light"
                        className="w-full h-full"
                        imgClassName="archive-media-zoom"
                      />
                    </div>
                    <div className="px-2.5 pt-3.5 pb-2 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="boite-nav-glide-sm font-serif text-[22px] sm:text-2xl font-normal text-[#2B2A28] group-hover:text-[#4A7497]">
                          {rel.title}
                        </h3>
                        <p className="mt-1 font-mono text-[13px] text-[#595550] tabular-nums">
                          {formatEditorialDate(rel.date)} · {rel.category}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#4A7497] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </TiltedCard>
              </article>
            ))}
          </div>

          <div className="mt-14 pt-8 border-t border-[var(--ivory-divider)] flex justify-center">
            <LiquidHoverButton
              type="button"
              tone="blue"
              magneticX={4.5}
              magneticY={3}
              onClick={() => onNavigate({ view: 'explore' })}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#242E38] text-[#F5F2EC] text-[15px] font-medium cursor-pointer"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 transition-transform duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] group-hover:-translate-x-1"
                aria-hidden="true"
              />
              <span>Return to Archive</span>
            </LiquidHoverButton>
          </div>
        </section>
      )}
    </article>
  );
}
