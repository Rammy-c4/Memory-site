import type { PublicRoute } from '../types/archive';
import { BrandWordmark } from './BrandWordmark';

interface PublicFooterProps {
  totalPublishedEvents: number;
  totalMediaPlates: number;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
}

export function PublicFooter({
  totalPublishedEvents,
  totalMediaPlates,
  onNavigate,
}: PublicFooterProps) {
  return (
    <footer className="bg-[#1D120D] text-[#DFD1C0] border-t border-[#322017]">
      <div className="archive-container py-12 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[#322017]">
          <div>
            <BrandWordmark tone="light" size="md" />
            <p className="mt-2.5 font-mono text-xs text-[#A38A7A] tabular-nums">
              {totalPublishedEvents} Events · {totalMediaPlates} Photos & Videos · 1998–2026
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm"
          >
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="text-[#DFD1C0] hover:text-[#FAF6EE] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="text-[#DFD1C0] hover:text-[#FAF6EE] transition-colors cursor-pointer"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'story' })}
              className="text-[#DFD1C0] hover:text-[#FAF6EE] transition-colors cursor-pointer"
            >
              Our Story
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'admin' })}
              className="text-[#75B6E2] hover:text-[#FAF6EE] transition-colors cursor-pointer"
            >
              Archive Administration
            </button>
          </nav>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#8D7465]">
          <p>ADWORDS moments</p>
          <p className="font-mono">Public Digital Event Archive</p>
        </div>
      </div>
    </footer>
  );
}
