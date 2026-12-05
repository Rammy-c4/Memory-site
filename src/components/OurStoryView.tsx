import { useRef } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { ArchiveEvent, PublicRoute } from '../types/archive';
import { formatEditorialDate, getHistoricalEvents } from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import { ArchivalImage } from './ArchivalImage';
import { ScrollParallaxFrame } from './InteractiveDepth';
import { LiquidHoverButton } from './LiquidHoverControl';
import { BlurText, TiltedCard } from './reactbits';

interface OurStoryViewProps {
  events: ArchiveEvent[];
  totalMediaPlates: number;
  onNavigate: (route: PublicRoute) => void;
}

export function OurStoryView({
  events,
  totalMediaPlates,
  onNavigate,
}: OurStoryViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const historicalEvents = getHistoricalEvents(events);
  const firstPlate = historicalEvents[0] ?? events[0];
  const secondPlate = historicalEvents[1] ?? events[1];

  useGSAP(
    () => {
      ensureGsapPlugins();
      const root = rootRef.current;
      if (!root || getPrefersReducedMotion()) return;
      const items = root.querySelectorAll<HTMLElement>('[data-story-plate]');
      if (items.length === 0) return;

      gsap.fromTo(
        items,
        { opacity: 0, y: 22, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: GSAP_DURATION.reveal,
          stagger: 0.09,
          ease: GSAP_EASE.editorial,
          clearProps: 'transform,opacity',
        }
      );
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="pt-28 pb-24 archive-container">
      <header className="pb-10 border-b border-[var(--ivory-divider)]">
        <BlurText
          text="Our Story"
          accentWord="Story"
          as="h1"
          triggerOnScroll={false}
          className="font-serif text-4xl sm:text-5xl lg:text-[60px] font-normal text-[#2B2A28] leading-[1.04] tracking-[-0.015em]"
        />
        <p className="mt-4 text-[17px] sm:text-lg text-[#595550] leading-relaxed max-w-2xl">
          ADWORDS moments is a public digital archive of our events, photographs, and video
          recordings from 1998 to the present.
        </p>

        <div className="mt-6 inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-2.5 rounded-full soft-frosted-panel font-mono text-[13px] sm:text-sm text-[#595550] tabular-nums">
          <span>{events.length} Events</span>
          <span aria-hidden="true" className="text-[#4A7497]">·</span>
          <span>{totalMediaPlates} Photographs & Videos</span>
          <span aria-hidden="true" className="text-[#4A7497]">·</span>
          <span>1998 — 2026</span>
        </div>
      </header>

      <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start">
        {firstPlate && (
          <figure data-story-plate>
            <TiltedCard intensity={0.85} sheenTone="cream">
              <button
                type="button"
                data-memory-cursor
                onPointerEnter={() => preloadEventAssets(firstPlate, 2)}
                onFocus={() => preloadEventAssets(firstPlate, 2)}
                onClick={() => onNavigate({ view: 'event', slug: firstPlate.slug })}
                className="group w-full text-left flex flex-col p-2.5 sm:p-3 rounded-[24px] overflow-hidden border border-[var(--ivory-border)] hover:border-white archive-card-surface cursor-pointer"
              >
                <div className="relative w-full aspect-[4/3] rounded-[15px] overflow-hidden bg-[#DFD6CA]">
                  <ScrollParallaxFrame travelPercent={4}>
                    <ArchivalImage
                      src={firstPlate.coverImageUrl}
                      alt={firstPlate.title}
                      loading="eager"
                      skeletonTone="light"
                      className="w-full h-full"
                      imgClassName="archive-media-zoom"
                    />
                  </ScrollParallaxFrame>
                </div>
                <div className="px-2.5 sm:px-3 pt-4 pb-2 flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="boite-nav-glide-sm font-serif text-[26px] sm:text-[30px] font-normal text-[#2B2A28] group-hover:text-[#4A7497]">
                      {firstPlate.title}
                    </h2>
                    <p className="mt-1.5 font-mono text-[13px] sm:text-sm text-[#595550] tabular-nums">
                      {formatEditorialDate(firstPlate.date)} · {firstPlate.venue}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#4A7497] opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </TiltedCard>
          </figure>
        )}

        {secondPlate && (
          <figure data-story-plate>
            <TiltedCard intensity={0.85} sheenTone="cream">
              <button
                type="button"
                data-memory-cursor
                onPointerEnter={() => preloadEventAssets(secondPlate, 2)}
                onFocus={() => preloadEventAssets(secondPlate, 2)}
                onClick={() => onNavigate({ view: 'event', slug: secondPlate.slug })}
                className="group w-full text-left flex flex-col p-2.5 sm:p-3 rounded-[24px] overflow-hidden border border-[var(--ivory-border)] hover:border-white archive-card-surface cursor-pointer"
              >
                <div className="relative w-full aspect-[4/3] rounded-[15px] overflow-hidden bg-[#DFD6CA]">
                  <ScrollParallaxFrame travelPercent={4}>
                    <ArchivalImage
                      src={secondPlate.coverImageUrl}
                      alt={secondPlate.title}
                      loading="eager"
                      skeletonTone="light"
                      className="w-full h-full"
                      imgClassName="archive-media-zoom"
                    />
                  </ScrollParallaxFrame>
                </div>
                <div className="px-2.5 sm:px-3 pt-4 pb-2 flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="boite-nav-glide-sm font-serif text-[26px] sm:text-[30px] font-normal text-[#2B2A28] group-hover:text-[#4A7497]">
                      {secondPlate.title}
                    </h2>
                    <p className="mt-1.5 font-mono text-[13px] sm:text-sm text-[#595550] tabular-nums">
                      {formatEditorialDate(secondPlate.date)} · {secondPlate.venue}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#4A7497] opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </TiltedCard>
          </figure>
        )}
      </section>

      <div className="mt-14 pt-8 border-t border-[var(--ivory-divider)] flex justify-start">
        <LiquidHoverButton
          type="button"
          tone="blue"
          magneticX={4.5}
          magneticY={3}
          onClick={() => onNavigate({ view: 'explore' })}
          className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#242E38] text-[#F5F2EC] text-[15px] font-medium cursor-pointer"
        >
          <span>Explore Events</span>
          <ArrowRight
            className="w-4 h-4 transition-transform duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] group-hover:translate-x-1"
            aria-hidden="true"
          />
        </LiquidHoverButton>
      </div>
    </div>
  );
}
