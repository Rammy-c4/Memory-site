import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import type { ArchiveEvent, PublicRoute } from '../types/archive';
import { filterEvents, formatEditorialDate } from '../utils/archiveLogic';
import { computePreviewTiltDeg } from '../utils/boiteHover';
import { preloadEventAssets } from '../utils/imagePreload';
import { EASE_EDITORIAL } from '../utils/motion';
import { BrandWordmark } from './BrandWordmark';
import { LiquidHoverButton, LiquidHoverLink } from './LiquidHoverControl';

interface PublicHeaderProps {
  route: PublicRoute;
  events: ArchiveEvent[];
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
}

export function PublicHeader({
  route,
  events,
  onNavigate,
}: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastRowPointerXRef = useRef<number | null>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const quickMatches = useMemo(() => {
    if (!quickQuery.trim()) return [];
    return filterEvents(events, {
      query: quickQuery,
      year: 'all',
      category: 'all',
      includeDrafts: false,
    }).slice(0, 5);
  }, [events, quickQuery]);

  const handleLink = (target: PublicRoute, sectionId?: string) => {
    setMobileOpen(false);
    setSearchOpen(false);
    onNavigate(target, sectionId);
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    onNavigate({ view: 'explore', query: cleaned || undefined });
  };

  const activeNavKey =
    route.view === 'home'
      ? 'home'
      : route.view === 'story'
        ? 'story'
        : 'explore';

  const navItems: Array<{
    key: 'home' | 'explore' | 'story';
    label: string;
    href: string;
    target: PublicRoute;
  }> = [
    { key: 'home', label: 'Home', href: '#/', target: { view: 'home' } },
    { key: 'explore', label: 'Explore', href: '#/explore', target: { view: 'explore' } },
    { key: 'story', label: 'Our Story', href: '#/our-story', target: { view: 'story' } },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-[70] pointer-events-none">
      <div className="archive-container pt-3.5 sm:pt-4">
        {/* Desktop Floating Frosted Liquid-Glass 3-Piece Header with Direction-Aware Liquid-Dome Hover */}
        <div className="hidden md:grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left Wordmark Pill */}
          <div className="justify-self-start pointer-events-auto">
            <LiquidHoverLink
              tone="ink"
              magneticX={4}
              magneticY={2.5}
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                handleLink({ view: 'home' });
              }}
              aria-label="ADWORDS moments — Home"
              className="liquid-glass inline-flex items-center px-5 py-2.5 rounded-full"
            >
              <BrandWordmark tone="dark" size="md" />
            </LiquidHoverLink>
          </div>

          {/* Center Navigation Pill with Spring-Gliding Active Capsule */}
          <nav
            aria-label="Primary archive navigation"
            className="liquid-glass pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-full"
          >
            {navItems.map((item) => {
              const isActive = activeNavKey === item.key;
              return (
                <div key={item.key} className="relative">
                  {isActive && (
                    <motion.span
                      layoutId="public-nav-active-pill"
                      aria-hidden="true"
                      transition={{
                        type: 'spring',
                        stiffness: 370,
                        damping: 32,
                        mass: 0.75,
                      }}
                      className="absolute inset-0 rounded-full bg-[#241812] shadow-[0_8px_20px_-8px_rgba(36,24,18,0.55)] pointer-events-none"
                    />
                  )}
                  <LiquidHoverLink
                    tone="ink"
                    disableLiquid={isActive}
                    magneticX={3.5}
                    magneticY={2.2}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLink(item.target);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative z-10 inline-flex items-center gap-2 px-4.5 py-2 rounded-full text-[15px] font-medium whitespace-nowrap transition-colors duration-250 ${
                      isActive ? 'text-[#FAF6EE]' : 'text-[#5B483D] hover:text-[#241812]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </LiquidHoverLink>
                </div>
              );
            })}
          </nav>

          {/* Right Trigger Pill — 3-Dot Cluster + Clip-Path Label Swap + Liquid-Dome Fill */}
          <div className="justify-self-end pointer-events-auto">
            <LiquidHoverButton
              type="button"
              tone={searchOpen ? 'blue' : 'ink'}
              magneticX={4}
              magneticY={2.5}
              data-open={searchOpen ? 'true' : 'false'}
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-label={searchOpen ? 'Close archive search' : 'Search archive'}
              aria-expanded={searchOpen}
              className={`liquid-glass inline-flex items-center gap-2.5 px-4.5 py-2.5 rounded-full text-[15px] font-medium cursor-pointer whitespace-nowrap ${
                searchOpen
                  ? '!bg-[#241812] text-[#FAF6EE] !border-[#241812]'
                  : 'text-[#241812]'
              }`}
            >
              <svg
                className="boite-dots-icon w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="8" cy="7" r="2.2" />
                <circle cx="16" cy="12" r="2.2" />
                <circle cx="8" cy="17" r="2.2" />
              </svg>
              <span className="boite-clip-stack" data-open={searchOpen ? 'true' : 'false'}>
                <span className="boite-clip-a">Search</span>
                <span className="boite-clip-b" aria-hidden={!searchOpen}>
                  Close
                </span>
              </span>
            </LiquidHoverButton>
          </div>
        </div>

        {/* Mobile Single Frosted Pill Header */}
        <div className="md:hidden pointer-events-auto liquid-glass rounded-full px-4 py-2 flex items-center justify-between gap-3">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleLink({ view: 'home' });
            }}
            aria-label="ADWORDS moments — Home"
            className="inline-flex items-center py-0.5"
          >
            <BrandWordmark tone="dark" size="sm" />
          </a>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-label={searchOpen ? 'Close archive search' : 'Search archive'}
              aria-expanded={searchOpen}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
                searchOpen ? 'text-[#44749A]' : 'text-[#241812]'
              }`}
            >
              {searchOpen ? <X className="w-4.5 h-4.5" /> : <Search className="w-4.5 h-4.5" />}
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => {
                setSearchOpen(false);
                setMobileOpen((prev) => !prev);
              }}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#241812] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Quick-Search Frosted Drawer */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="header-search-panel"
            data-lenis-prevent
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
            className="pointer-events-auto mt-3 archive-container"
          >
            <div className="glass-ivory-panel rounded-[28px] px-5 sm:px-7 py-5 sm:py-6 text-[#241812]">
              <form
                onSubmit={handleQuickSearchSubmit}
                className="flex items-center gap-3 border-b border-[var(--ivory-divider)] pb-3.5"
              >
                <Search className="w-4 h-4 text-[#44749A] shrink-0" aria-hidden="true" />
                <label htmlFor="header-quick-search" className="sr-only">
                  Search events by title, venue, or year
                </label>
                <input
                  ref={searchInputRef}
                  id="header-quick-search"
                  type="text"
                  role="searchbox"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search events by title, venue, category, or year..."
                  className="flex-1 bg-transparent text-lg sm:text-2xl font-serif text-[#241812] placeholder:text-[#7E6D61] focus:outline-none"
                />
                {quickQuery && (
                  <button
                    type="button"
                    onClick={() => setQuickQuery('')}
                    aria-label="Clear search text"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#7E6D61] hover:text-[#241812] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <LiquidHoverButton
                  type="submit"
                  tone="blue"
                  magneticX={3.5}
                  magneticY={2}
                  className="px-5 py-2.5 rounded-full bg-[#241812] text-[#FAF6EE] text-sm font-medium cursor-pointer whitespace-nowrap"
                >
                  <span>Search</span>
                </LiquidHoverButton>
              </form>

              {quickQuery.trim() && (
                <div className="mt-4">
                  {quickMatches.length === 0 ? (
                    <p className="text-sm text-[#7E6D61] py-2">
                      No matching events for “{quickQuery.trim()}”. Press Search to browse the
                      full archive.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--ivory-divider)]">
                      {quickMatches.map((evt, rowIdx) => (
                        <li key={evt.id} className="relative">
                          <button
                            type="button"
                            onPointerEnter={() => {
                              preloadEventAssets(evt);
                              lastRowPointerXRef.current = null;
                            }}
                            onPointerMove={(e) => {
                              if (e.pointerType !== 'mouse') return;
                              const prevX = lastRowPointerXRef.current;
                              lastRowPointerXRef.current = e.clientX;
                              const deltaX = prevX !== null ? e.clientX - prevX : 0;
                              const baseDeg = rowIdx % 2 === 0 ? -2.8 : 2.4;
                              const tilt = computePreviewTiltDeg(deltaX, baseDeg, 6.5);
                              e.currentTarget.style.setProperty('--preview-r', `${tilt}deg`);
                            }}
                            onFocus={() => preloadEventAssets(evt)}
                            onClick={() => handleLink({ view: 'event', slug: evt.slug })}
                            className="boite-nav-row relative w-full py-3.5 flex items-center justify-between gap-4 text-left group cursor-pointer"
                          >
                            <div className="min-w-0 boite-nav-glide flex-col !items-start">
                              <p className="font-serif text-xl sm:text-2xl text-[#241812] group-hover:text-[#44749A] transition-colors truncate max-w-full">
                                {evt.title}
                              </p>
                              <p className="mt-0.5 text-[13px] font-mono text-[#5B483D] tabular-nums">
                                {formatEditorialDate(evt.date)} · {evt.venue} · {evt.category}
                              </p>
                            </div>

                            {/* Floating Rotated Frosted Thumbnail Preview Plate on Hover */}
                            <span
                              aria-hidden="true"
                              className="boite-row-preview hidden md:block pointer-events-none absolute right-14 top-1/2 z-20 w-28 aspect-[4/3] rounded-[14px] p-1.5 soft-ivory-mat shadow-[0_18px_36px_-18px_rgba(36,24,18,0.34)]"
                            >
                              <img
                                src={evt.coverImageUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover rounded-[8px]"
                              />
                            </span>

                            <ArrowRight
                              className="w-4 h-4 text-[#44749A] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] group-hover:translate-x-1.5"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            key="mobile-nav-drawer"
            data-lenis-prevent
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
            aria-label="Mobile navigation"
            className="md:hidden pointer-events-auto mt-3 archive-container"
          >
            <div className="glass-ivory-panel rounded-[28px] px-5 py-4 text-[#241812] flex flex-col">
              {navItems.map((item) => {
                const isActive = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleLink(item.target)}
                    className={`boite-nav-row text-left font-serif text-2xl py-3 border-b border-[var(--ivory-divider)] flex items-center justify-between cursor-pointer ${
                      isActive ? 'text-[#44749A] font-medium' : 'text-[#241812]'
                    }`}
                  >
                    <span className="boite-nav-glide">{item.label}</span>
                    <ArrowRight className="w-4 h-4 opacity-50" aria-hidden="true" />
                  </button>
                );
              })}
              <div className="pt-4 flex items-center justify-between text-sm">
                <span className="font-mono text-[#5B483D]">1998 — 2026</span>
                <button
                  type="button"
                  onClick={() => handleLink({ view: 'admin' })}
                  className="font-mono uppercase tracking-[0.08em] text-[13px] text-[#44749A] hover:text-[#241812] py-1 cursor-pointer"
                >
                  Archive Administration
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
