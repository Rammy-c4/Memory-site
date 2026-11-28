import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, Search, X } from 'lucide-react';
import {
  Flip,
  GSAP_EASE,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type {
  ArchiveEvent,
  CuratedCollection,
  EventCategory,
  PublicRoute,
} from '../types/archive';
import {
  filterEvents,
  formatEditorialDate,
  getAvailableCategories,
  getAvailableYears,
} from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import { ArchivalImage } from './ArchivalImage';
import { BlurText, TiltedCard } from './reactbits';

interface ExploreViewProps {
  events: ArchiveEvent[];
  collections: CuratedCollection[];
  initialCollectionId?: string;
  initialQuery?: string;
  onClearCollection: () => void;
  onNavigate: (route: PublicRoute) => void;
}

export function ExploreView({
  events,
  collections,
  initialCollectionId,
  initialQuery,
  onClearCollection,
  onNavigate,
}: ExploreViewProps) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');

  const gridRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const availableYears = useMemo(() => getAvailableYears(events, false), [events]);
  const availableCategories = useMemo(() => getAvailableCategories(events, false), [events]);

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === initialCollectionId),
    [collections, initialCollectionId]
  );

  const filteredEvents = useMemo(
    () =>
      filterEvents(events, {
        query,
        year: selectedYear,
        category: selectedCategory,
        collectionId: initialCollectionId,
        includeDrafts: false,
      }),
    [events, query, selectedYear, selectedCategory, initialCollectionId]
  );

  const filteredKey = useMemo(
    () => filteredEvents.map((e) => e.id).join('|'),
    [filteredEvents]
  );

  const captureGridFlipState = () => {
    ensureGsapPlugins();
    if (getPrefersReducedMotion() || !gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('[data-flip-id]');
    if (cards.length > 0) {
      flipStateRef.current = Flip.getState(cards);
    }
  };

  useLayoutEffect(() => {
    ensureGsapPlugins();
    const state = flipStateRef.current;
    flipStateRef.current = null;

    if (!gridRef.current || getPrefersReducedMotion()) return;
    const cards = gridRef.current.querySelectorAll('[data-flip-id]');
    if (cards.length === 0) return;

    if (state) {
      Flip.from(state, {
        targets: cards,
        duration: 0.44,
        ease: GSAP_EASE.editorial,
        stagger: 0.025,
        scale: false,
        simple: true,
        onEnter: (elements) =>
          gsap.fromTo(
            elements,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.36,
              stagger: 0.035,
              ease: GSAP_EASE.editorial,
              clearProps: 'transform,opacity',
            }
          ),
      });
    } else {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 20, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.54,
          stagger: 0.055,
          ease: GSAP_EASE.editorial,
          clearProps: 'transform,opacity',
        }
      );
    }
  }, [filteredKey]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    selectedYear !== 'all' ||
    selectedCategory !== 'all' ||
    Boolean(initialCollectionId);

  const handleQueryChange = (nextQuery: string) => {
    captureGridFlipState();
    setQuery(nextQuery);
  };

  const handleYearChange = (year: string) => {
    captureGridFlipState();
    setSelectedYear(year);
  };

  const handleCategoryChange = (cat: EventCategory | 'all') => {
    captureGridFlipState();
    setSelectedCategory(cat);
  };

  const resetAllFilters = () => {
    captureGridFlipState();
    setQuery('');
    setSelectedYear('all');
    setSelectedCategory('all');
    if (initialCollectionId || initialQuery) {
      onClearCollection();
    }
  };

  return (
    <div className="pt-28 pb-24 archive-container">
      {/* Page Header */}
      <div className="pb-7 border-b border-[#DFD1C0] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BlurText
            text={activeCollection ? activeCollection.title : 'Explore Events'}
            accentWord={activeCollection ? undefined : 'Events'}
            as="h1"
            triggerOnScroll={false}
            className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal text-[#241610] leading-[1.04] tracking-[-0.01em]"
          />
          {activeCollection && (
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#5C4538]">
              {activeCollection.description && <span>{activeCollection.description}</span>}
              <button
                type="button"
                onClick={onClearCollection}
                className="text-xs font-medium text-[#3B85B8] underline hover:text-[#241610] cursor-pointer"
              >
                Show all events
              </button>
            </div>
          )}
        </div>
        <p
          className="font-mono text-xs text-[#846A5A] tabular-nums shrink-0"
          data-testid="explore-result-count"
        >
          {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
        </p>
      </div>

      {/* Warm Cream Pill Search & Filter Controls */}
      <div className="py-7 border-b border-[#DFD1C0] space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          {/* Search Input */}
          <div className="lg:col-span-5">
            <label
              htmlFor="archive-search"
              className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#846A5A] mb-2"
            >
              Search
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#3B85B8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="archive-search"
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search events..."
                className="w-full h-11 pl-11 pr-10 rounded-full bg-[#FFFDF8] border border-[#DFD1C0] text-sm text-[#241610] placeholder:text-[#9A8170] focus:border-[#75B6E2] focus:outline-none transition-colors duration-200"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleQueryChange('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#846A5A] hover:text-[#241610] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Year Pill Bar */}
          <div className="lg:col-span-7">
            <span className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#846A5A] mb-2">
              Year
            </span>
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by year"
            >
              {['all', ...availableYears].map((year) => {
                const isSelected = selectedYear === year;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => handleYearChange(year)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono tabular-nums border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#241610] text-[#FAF6EE] border-[#241610]'
                        : 'bg-[#FFFDF8] text-[#5C4538] border-[#DFD1C0] hover:border-[#75B6E2] hover:text-[#241610]'
                    }`}
                  >
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#75B6E2]" aria-hidden="true" />
                    )}
                    <span>{year === 'all' ? 'All' : year}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Pill Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by category"
          >
            {(['all', ...availableCategories] as Array<EventCategory | 'all'>).map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#241610] text-[#FAF6EE] border-[#241610]'
                      : 'bg-[#FFFDF8] text-[#5C4538] border-[#DFD1C0] hover:border-[#75B6E2] hover:text-[#241610]'
                  }`}
                >
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#75B6E2]" aria-hidden="true" />
                  )}
                  <span>{cat === 'all' ? 'All Categories' : cat}</span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="self-start sm:self-auto text-xs font-medium text-[#3B85B8] hover:text-[#241610] underline cursor-pointer whitespace-nowrap transition-colors"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Editorial Event Grid */}
      {filteredEvents.length === 0 ? (
        <div className="py-24 text-center max-w-sm mx-auto">
          <h2 className="font-serif text-3xl text-[#241610]">No events found.</h2>
          <p className="mt-2 text-sm text-[#5C4538]">
            Try clearing a filter or searching by another year or category.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#241610] text-[#FAF6EE] text-sm font-medium hover:bg-[#3B85B8] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start"
          data-testid="explore-event-grid"
        >
          {filteredEvents.map((event, idx) => {
            const aspectClass = idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-[16/11]';

            return (
              <article key={event.id} data-flip-id={event.id}>
                <TiltedCard intensity={0.85} sheenTone="cream" testId="explore-tilt-card">
                  <button
                    type="button"
                    onPointerEnter={() => preloadEventAssets(event, 2)}
                    onFocus={() => preloadEventAssets(event, 2)}
                    onClick={() => onNavigate({ view: 'event', slug: event.slug })}
                    className="group w-full text-left flex flex-col bg-[#FFFDF8] border border-[#DFD1C0] hover:border-[#75B6E2] archive-card-surface cursor-pointer"
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#EFE6DA] ${aspectClass}`}
                    >
                      <ArchivalImage
                        src={event.coverImageUrl}
                        alt={event.title}
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        skeletonTone="light"
                        className="w-full h-full"
                        imgClassName="archive-media-zoom"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#241610]/55 via-[#241610]/12 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
                      />
                      {(event.venue || event.location) && (
                        <div
                          aria-hidden="true"
                          data-depth-overlay="true"
                          className="hidden sm:flex flex-col gap-0.5 absolute bottom-3.5 left-3.5 right-24 px-3.5 py-2 rounded-xl liquid-glass-dark text-[#FAF6EE] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                        >
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#99CBF0] truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {[event.venue, event.location].filter(Boolean).join(', ')}
                          </span>
                          {event.coverImageCaption && (
                            <span className="text-[11px] text-[#FAF6EE]/88 line-clamp-1">
                              {event.coverImageCaption}
                            </span>
                          )}
                        </div>
                      )}
                      <span
                        aria-hidden="true"
                        data-depth-overlay="true"
                        className="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full liquid-glass-dark text-[#FAF6EE] text-xs font-medium inline-flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-[opacity,translate] duration-400 ease-out pointer-events-none"
                      >
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#75B6E2]" />
                      </span>
                    </div>

                    <div className="px-6 py-5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-serif text-2xl sm:text-[26px] font-normal text-[#241610] group-hover:text-[#3B85B8] transition-colors duration-200 leading-snug">
                          {event.title}
                        </h2>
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
      )}
    </div>
  );
}
