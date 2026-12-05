import { useEffect, useState } from 'react';
import { useSmoothScroll } from '../animation/SmoothScrollProvider';
import { computeActiveChapterIndex } from '../utils/waltonScroll';

export interface ScrollChapterItem {
  id: string;
  label: string;
}

interface ScrollChapterRailProps {
  chapters: ScrollChapterItem[];
}

/**
 * Walton-inspired floating right-edge frosted chapter progress rail.
 * Appears subtly once the visitor begins scrolling down the homepage, displaying
 * an elongated vertical progress capsule for the active chapter and allowing
 * single-click smooth jumps to any section.
 */
export function ScrollChapterRail({ chapters }: ScrollChapterRailProps) {
  const { scrollTo } = useSmoothScroll();
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sectionProgress, setSectionProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || chapters.length === 0) return;

    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setVisible(scrollY > 180);

      const tops = chapters.map((ch) => {
        const el = document.getElementById(ch.id);
        if (!el) return 0;
        return el.getBoundingClientRect().top + scrollY;
      });

      const state = computeActiveChapterIndex(
        scrollY,
        tops,
        document.documentElement.scrollHeight,
        window.innerHeight
      );
      setActiveIndex(state.activeIndex);
      setSectionProgress(state.sectionProgress);
    };

    const scheduleMeasure = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [chapters]);

  if (chapters.length === 0) return null;

  const handleJump = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      scrollTo(target, { offset: 0 });
    }
  };

  return (
    <nav
      aria-label="Homepage chapters"
      data-testid="scroll-chapter-rail"
      className={`hidden 2xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-2.5 px-2.5 py-3.5 rounded-full liquid-glass transition-all duration-300 ${
        visible
          ? 'opacity-100 translate-x-0 pointer-events-auto'
          : 'opacity-0 translate-x-4 pointer-events-none'
      }`}
    >
      {chapters.map((chapter, idx) => {
        const isActive = idx === activeIndex;
        return (
          <button
            key={chapter.id}
            type="button"
            onClick={() => handleJump(chapter.id)}
            aria-label={`Jump to ${chapter.label}`}
            aria-current={isActive ? 'location' : undefined}
            className="group relative flex items-center justify-center w-5 py-0.5 cursor-pointer focus-visible:outline-none"
          >
            {/* Hover Chapter Tooltip */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-8 px-3.5 py-1.5 rounded-full bg-[#241812]/92 border border-[#FAF6EE]/20 text-[13px] font-mono text-[#FAF6EE] shadow-[0_10px_24px_-12px_rgba(36,24,18,0.48)] whitespace-nowrap opacity-0 translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.13,0.93,0.13,0.93)]"
            >
              {chapter.label}
            </span>

            {/* Elongated Active Progress Capsule vs Quiet Inactive Dot */}
            <span
              className={`relative block rounded-full overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.13,0.93,0.13,0.93)] ${
                isActive
                  ? 'w-[5px] h-7 bg-[#241812]/16'
                  : 'w-[5px] h-[5px] bg-[#241812]/28 group-hover:bg-[#44749A] group-hover:h-3.5'
              }`}
            >
              {isActive && (
                <span
                  style={{
                    height: `${Math.max(24, Math.round(sectionProgress * 100))}%`,
                  }}
                  className="absolute top-0 inset-x-0 rounded-full bg-[#44749A] transition-[height] duration-150"
                />
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
