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
    <footer
      className="relative bg-[#1E140F] text-[#E6DACB] border-t border-[#FAF6EE]/10 overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(74% 62% at 50% 108%, rgba(164, 200, 232, 0.2), transparent 64%), radial-gradient(58% 48% at 14% 12%, rgba(250, 246, 238, 0.06), transparent 60%), linear-gradient(180deg, #1E140F 0%, #170F0B 100%)',
      }}
    >
      <div className="archive-container relative z-10 pt-16 sm:pt-20 pb-10 sm:pb-12">
        <div className="glass-chocolate-panel rounded-[28px] px-6 sm:px-9 py-7 sm:py-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <BrandWordmark tone="light" size="md" />
            <p className="mt-3 font-mono text-[13px] sm:text-sm text-[#D7C9B8] tabular-nums">
              {totalPublishedEvents} Events · {totalMediaPlates} Photos &amp; Videos · 1998–2026
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] font-medium"
          >
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="boite-nav-row group inline-flex items-center gap-2 text-[#FAF6EE]/88 hover:text-[#C6DFF4] transition-colors cursor-pointer"
            >
              <span className="boite-nav-glide">Home</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'explore' })}
              className="boite-nav-row group inline-flex items-center gap-2 text-[#FAF6EE]/88 hover:text-[#C6DFF4] transition-colors cursor-pointer"
            >
              <span className="boite-nav-glide">Explore</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'story' })}
              className="boite-nav-row group inline-flex items-center gap-2 text-[#FAF6EE]/88 hover:text-[#C6DFF4] transition-colors cursor-pointer"
            >
              <span className="boite-nav-glide">Our Story</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'admin' })}
              className="boite-nav-row group inline-flex items-center gap-2 text-[#C6DFF4] hover:text-[#FAF6EE] transition-colors cursor-pointer"
            >
              <span className="boite-nav-glide">Archive Administration</span>
            </button>
          </nav>
        </div>

        {/* Monumental Architectural Closing Brand Wordmark */}
        <div
          aria-hidden="true"
          className="mt-14 sm:mt-16 pt-6 border-t border-[#FAF6EE]/10 select-none overflow-hidden"
        >
          <p className="font-serif font-normal tracking-[-0.04em] leading-[0.88] text-center whitespace-nowrap text-[clamp(2.4rem,9.2vw,8.75rem)] text-[#FAF6EE]/92">
            ADWORDS{' '}
            <span className="italic font-light text-[#C6DFF4]/88">moments</span>
          </p>
        </div>

        <div className="mt-8 pt-5 border-t border-[#FAF6EE]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] sm:text-sm text-[#D7C9B8]/82">
          <p>ADWORDS moments — Digital Archive</p>
          <p className="font-mono">Public Event Photography &amp; Film Collection</p>
        </div>
      </div>
    </footer>
  );
}
