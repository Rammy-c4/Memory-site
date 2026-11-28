import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import type { ArchiveEvent, PublicRoute } from '../types/archive';
import { filterEvents, formatEditorialDate } from '../utils/archiveLogic';
import { preloadEventAssets } from '../utils/imagePreload';
import { EASE_EDITORIAL } from '../utils/motion';
import { BrandWordmark } from './BrandWordmark';

interface PublicHeaderProps {
  route: PublicRoute;
  events: ArchiveEvent[];
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
}

export function PublicHeader({ route, events, onNavigate }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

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
    <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
      <div className="archive-container pt-3.5 sm:pt-4">
        {/* Desktop Floating Frosted Liquid-Glass 3-Piece Header */}
        <div className="hidden md:grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left Wordmark Pill */}
          <div className="justify-self-start pointer-events-auto">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                handleLink({ view: 'home' });
              }}
              aria-label="ADWORDS moments — Home"
              className="liquid-glass inline-flex items-center px-5 py-2.5 rounded-full transition-colors duration-200 hover:border-[#75B6E2]"
            >
              <BrandWordmark tone="dark" size="md" />
            </a>
          </div>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Primary archive navigation"
            className="liquid-glass pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-full"
          >
            {navItems.map((item) => {
              const isActive = activeNavKey === item.key;
              return (
                <a
                  key={item.key}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(item.target);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#241610] text-[#FAF6EE]'
                      : 'text-[#5C4538] hover:text-[#241610]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#75B6E2]"
                    />
                  )}
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Circular Search Trigger */}
          <div className="justify-self-end pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-label={searchOpen ? 'Close archive search' : 'Search archive'}
              aria-expanded={searchOpen}
              className={`liquid-glass inline-flex items-center justify-center w-11 h-11 rounded-full transition-colors duration-200 cursor-pointer ${
                searchOpen
                  ? 'bg-[#241610] text-[#FAF6EE] border-[#241610]'
                  : 'text-[#241610] hover:border-[#75B6E2] hover:text-[#3B85B8]'
              }`}
            >
              {searchOpen ? (
                <X className="w-[18px] h-[18px]" aria-hidden="true" />
              ) : (
                <Search className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
            </button>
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
                searchOpen ? 'text-[#3B85B8]' : 'text-[#241610]'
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
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#241610] cursor-pointer"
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
            <div className="liquid-glass rounded-3xl px-5 sm:px-7 py-5 sm:py-6 text-[#241610]">
              <form
                onSubmit={handleQuickSearchSubmit}
                className="flex items-center gap-3 border-b border-[#DFD1C0] pb-3.5"
              >
                <Search className="w-4 h-4 text-[#3B85B8] shrink-0" aria-hidden="true" />
                <label htmlFor="header-quick-search" className="sr-only">
                  Search events by title, venue, or year
                </label>
                <input
                  ref={searchInputRef}
                  id="header-quick-search"
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search events by title, venue, category, or year..."
                  className="flex-1 bg-transparent text-base sm:text-xl font-serif text-[#241610] placeholder:text-[#846A5A] focus:outline-none"
                />
                {quickQuery && (
                  <button
                    type="button"
                    onClick={() => setQuickQuery('')}
                    aria-label="Clear search text"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#846A5A] hover:text-[#241610] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#241610] text-[#FAF6EE] text-xs font-medium hover:bg-[#3B85B8] transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  Search
                </button>
              </form>

              {quickQuery.trim() && (
                <div className="mt-4">
                  {quickMatches.length === 0 ? (
                    <p className="text-xs text-[#846A5A] py-2">
                      No matching events for “{quickQuery.trim()}”. Press Search to browse the
                      full archive.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#EDE3D6]">
                      {quickMatches.map((evt) => (
                        <li key={evt.id}>
                          <button
                            type="button"
                            onPointerEnter={() => preloadEventAssets(evt)}
                            onFocus={() => preloadEventAssets(evt)}
                            onClick={() => handleLink({ view: 'event', slug: evt.slug })}
                            className="w-full py-3.5 flex items-center justify-between gap-4 text-left group cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="font-serif text-lg text-[#241610] group-hover:text-[#3B85B8] transition-colors truncate">
                                {evt.title}
                              </p>
                              <p className="text-xs font-mono text-[#846A5A] tabular-nums">
                                {formatEditorialDate(evt.date)} · {evt.venue} · {evt.category}
                              </p>
                            </div>
                            <ArrowRight
                              className="w-4 h-4 text-[#3B85B8] shrink-0 transition-transform group-hover:translate-x-0.5"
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
            <div className="liquid-glass rounded-3xl px-5 py-4 text-[#241610] flex flex-col">
              {navItems.map((item) => {
                const isActive = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleLink(item.target)}
                    className={`text-left font-serif text-2xl py-3 border-b border-[#EDE3D6] flex items-center justify-between cursor-pointer ${
                      isActive ? 'text-[#3B85B8] font-medium' : 'text-[#241610]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-4 h-4 opacity-50" aria-hidden="true" />
                  </button>
                );
              })}
              <div className="pt-3.5 flex items-center justify-between text-xs">
                <span className="font-mono text-[#846A5A]">1998 — 2026</span>
                <button
                  type="button"
                  onClick={() => handleLink({ view: 'admin' })}
                  className="font-mono uppercase tracking-[0.08em] text-[#3B85B8] hover:text-[#241610] py-1 cursor-pointer"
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
