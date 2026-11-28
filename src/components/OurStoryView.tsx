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
      <header className="pb-10 border-b border-[#DFD1C0]">
        <BlurText
          text="Our Story"
          accentWord="Story"
          as="h1"
          triggerOnScroll={false}
          className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal text-[#241610] leading-[1.04] tracking-[-0.01em]"
        />
        <p className="mt-4 text-base text-[#5C4538] leading-relaxed max-w-xl">
          ADWORDS moments is a public digital archive of our events, photographs, and video
          recordings from 1998 to the present.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-[#846A5A] tabular-nums">
          <span>{events.length} Events</span>
          <span aria-hidden="true">·</span>
          <span>{totalMediaPlates} Photographs & Videos</span>
          <span aria-hidden="true">·</span>
          <span>1998 — 2026</span>
        </div>
      </header>

      <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start">
        {firstPlate && (
          <figure data-story-plate>
            <TiltedCard intensity={0.85} sheenTone="cream">
              <button
                type="button"
                onPointerEnter={() => preloadEventAssets(firstPlate, 2)}
                onFocus={() => preloadEventAssets(firstPlate, 2)}
                onClick={() => onNavigate({ view: 'event', slug: firstPlate.slug })}
                className="group w-full text-left flex flex-col bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer"
              >
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#EFE6DA]">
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
                <div className="px-6 py-5 flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-[26px] font-normal text-[#241610] group-hover:text-[#3B85B8] transition-colors">
                      {firstPlate.title}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-[#846A5A] tabular-nums">
                      {formatEditorialDate(firstPlate.date)} · {firstPlate.venue}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#3B85B8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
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
                onPointerEnter={() => preloadEventAssets(secondPlate, 2)}
                onFocus={() => preloadEventAssets(secondPlate, 2)}
                onClick={() => onNavigate({ view: 'event', slug: secondPlate.slug })}
                className="group w-full text-left flex flex-col bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer"
              >
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#EFE6DA]">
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
                <div className="px-6 py-5 flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-[26px] font-normal text-[#241610] group-hover:text-[#3B85B8] transition-colors">
                      {secondPlate.title}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-[#846A5A] tabular-nums">
                      {formatEditorialDate(secondPlate.date)} · {secondPlate.venue}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#3B85B8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </TiltedCard>
          </figure>
        )}
      </section>

      <div className="mt-14 pt-8 border-t border-[#DFD1C0] flex justify-start">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'explore' })}
          className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#241610] text-[#FAF6EE] text-sm font-medium hover:bg-[#3B85B8] transition-colors cursor-pointer"
        >
          Explore Events
          <ArrowRight
            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
