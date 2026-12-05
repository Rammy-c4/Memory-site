import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MediaItem } from '../types/archive';
import {
  formatEditorialDate,
  getNextMediaIndex,
  getPrevMediaIndex,
} from '../utils/archiveLogic';
import {
  EASE_EDITORIAL,
  computeFlipDelta,
  getSlideDirection,
  type RectBox,
} from '../utils/motion';
import { ArchivalVideoPlayer } from './ArchivalVideoPlayer';

interface MediaViewerModalProps {
  items: MediaItem[];
  activeIndex: number | null;
  initialIndex?: number | null;
  sourceRect?: RectBox;
  eventTitle?: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 54,
    rotateY: direction * -7.5,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    transition: {
      duration: 0.42,
      ease: EASE_EDITORIAL,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -54,
    rotateY: direction * 7.5,
    scale: 0.96,
    transition: {
      duration: 0.24,
      ease: EASE_EDITORIAL,
    },
  }),
};

export function MediaViewerModal({
  items,
  activeIndex,
  initialIndex = null,
  sourceRect,
  eventTitle,
  onClose,
  onSelectIndex,
}: MediaViewerModalProps) {
  const isOpen = activeIndex !== null && items.length > 0;
  const currentItem = isOpen ? items[activeIndex] ?? items[0] : null;
  const shouldReduceMotion = useReducedMotion();

  const [isZoomed, setIsZoomed] = useState(false);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const prevIndexRef = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const stageFlipDelta = useMemo(() => {
    if (!sourceRect || shouldReduceMotion || typeof window === 'undefined') return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const stageW = Math.min(vw - (vw >= 640 ? 160 : 32), 1160);
    const stageH = Math.max(240, vh - 210);
    const targetRect: RectBox = {
      left: (vw - stageW) / 2,
      top: 76,
      width: stageW,
      height: stageH,
    };
    return computeFlipDelta(sourceRect, targetRect);
  }, [sourceRect, shouldReduceMotion]);

  const exitFlipDelta = useMemo(() => {
    if (shouldReduceMotion || typeof window === 'undefined' || !currentItem) {
      return null;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const stageW = Math.min(vw - (vw >= 640 ? 160 : 32), 1160);
    const stageH = Math.max(240, vh - 210);
    const targetRect: RectBox = {
      left: (vw - stageW) / 2,
      top: 76,
      width: stageW,
      height: stageH,
    };

    const escapedId =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(currentItem.id)
        : currentItem.id.replace(/"/g, '\\"');
    const liveTile = document.querySelector<HTMLElement>(
      `[data-media-id="${escapedId}"]`
    );
    if (liveTile) {
      const rect = liveTile.getBoundingClientRect();
      const inView =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.top < vh &&
        rect.right > 0 &&
        rect.left < vw;
      if (inView) {
        return computeFlipDelta(
          { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
          targetRect
        );
      }
    }

    if (
      stageFlipDelta &&
      initialIndex !== null &&
      activeIndex !== null &&
      activeIndex === initialIndex
    ) {
      return stageFlipDelta;
    }
    return null;
  }, [currentItem, stageFlipDelta, initialIndex, activeIndex, shouldReduceMotion]);

  useEffect(() => {
    if (activeIndex === null) {
      prevIndexRef.current = null;
      setIsZoomed(false);
      return;
    }
    if (prevIndexRef.current !== null && prevIndexRef.current !== activeIndex) {
      setSlideDirection(getSlideDirection(prevIndexRef.current, activeIndex, items.length));
    }
    prevIndexRef.current = activeIndex;
    setIsZoomed(false);
  }, [activeIndex, items.length]);

  const navigateTo = (nextIdx: number, explicitDirection?: 1 | -1) => {
    if (activeIndex === null || items.length <= 1) return;
    setSlideDirection(
      explicitDirection ?? getSlideDirection(activeIndex, nextIdx, items.length)
    );
    setIsZoomed(false);
    onSelectIndex(nextIdx);
  };

  const handleNext = () => {
    if (activeIndex === null || items.length <= 1) return;
    navigateTo(getNextMediaIndex(activeIndex, items.length), 1);
  };

  const handlePrev = () => {
    if (activeIndex === null || items.length <= 1) return;
    navigateTo(getPrevMediaIndex(activeIndex, items.length), -1);
  };

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen?.();
        } else if (isZoomed) {
          setIsZoomed(false);
        } else {
          onClose();
        }
      } else if (
        e.key === 'ArrowRight' &&
        items.length > 1 &&
        (currentItem?.type !== 'video' || e.shiftKey)
      ) {
        setSlideDirection(1);
        setIsZoomed(false);
        onSelectIndex(getNextMediaIndex(activeIndex, items.length));
      } else if (
        e.key === 'ArrowLeft' &&
        items.length > 1 &&
        (currentItem?.type !== 'video' || e.shiftKey)
      ) {
        setSlideDirection(-1);
        setIsZoomed(false);
        onSelectIndex(getPrevMediaIndex(activeIndex, items.length));
      } else if ((e.key === 'z' || e.key === 'Z') && currentItem?.type === 'photo') {
        setIsZoomed((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, items.length, currentItem?.type, isZoomed, onClose, onSelectIndex]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isZoomed || currentItem?.type === 'video') return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      isZoomed ||
      currentItem?.type === 'video' ||
      touchStartX.current === null ||
      items.length <= 1
    ) {
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 48) {
      if (deltaX < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && currentItem && activeIndex !== null && (
        <motion.div
          key="media-viewer-backdrop"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
          role="dialog"
          aria-modal="true"
          aria-label={`Media viewer: ${currentItem.title}`}
          className="fixed inset-0 z-[80] bg-[#121820]/94 backdrop-blur-md text-[#F5F2EC] flex flex-col"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 px-5 sm:px-8 h-16 border-b border-[#DCE8F4]/14 shrink-0 bg-[#182029]/86">
            <div className="min-w-0 flex items-center gap-3 text-sm sm:text-[15px] text-[#C8D3DE]">
              <span className="font-mono tabular-nums text-[#F5F2EC]">
                {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
              </span>
              {eventTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{eventTitle}</span>
                </>
              )}
              {currentItem.type === 'video' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 text-[#B9D4EC]">
                    <Film className="w-3.5 h-3.5" aria-hidden="true" />
                    Video Highlight
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {currentItem.type === 'photo' && (
                <button
                  type="button"
                  onClick={() => setIsZoomed((prev) => !prev)}
                  aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
                  aria-pressed={isZoomed}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors duration-200 cursor-pointer ${
                    isZoomed
                      ? 'bg-[#9BC0E0] text-[#1B232C] border-[#9BC0E0]'
                      : 'border-[#DCE8F4]/22 text-[#F5F2EC] hover:border-[#B9D4EC] hover:text-[#B9D4EC]'
                  }`}
                >
                  {isZoomed ? (
                    <ZoomOut className="w-4.5 h-4.5" />
                  ) : (
                    <ZoomIn className="w-4.5 h-4.5" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close media viewer"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#DCE8F4]/22 text-[#F5F2EC] hover:bg-[#9BC0E0] hover:text-[#1B232C] hover:border-[#9BC0E0] transition-colors duration-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Stage */}
          <div
            style={{ perspective: '1400px' }}
            className="relative flex-1 min-h-0 flex items-center justify-center px-4 sm:px-20 py-5 overflow-hidden"
          >
            {items.length > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous media item"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full absolute left-5 top-1/2 -translate-y-1/2 liquid-glass-dark text-[#F5F2EC] hover:bg-[#9BC0E0] hover:text-[#1B232C] hover:border-[#9BC0E0] transition-colors duration-200 cursor-pointer z-20"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <motion.div
              initial={
                stageFlipDelta
                  ? {
                      x: stageFlipDelta.x,
                      y: stageFlipDelta.y,
                      scale: Math.min(stageFlipDelta.scaleX, stageFlipDelta.scaleY),
                      opacity: 0.72,
                    }
                  : { opacity: 0, scale: 0.96 }
              }
              animate={{
                x: 0,
                y: 0,
                scale: 1,
                opacity: 1,
                transition: {
                  duration: shouldReduceMotion ? 0.01 : 0.38,
                  ease: EASE_EDITORIAL,
                },
              }}
              exit={
                exitFlipDelta
                  ? {
                      x: exitFlipDelta.x,
                      y: exitFlipDelta.y,
                      scale: Math.min(exitFlipDelta.scaleX, exitFlipDelta.scaleY),
                      opacity: 0,
                      transition: {
                        duration: shouldReduceMotion ? 0.01 : 0.3,
                        ease: EASE_EDITORIAL,
                      },
                    }
                  : {
                      opacity: 0,
                      scale: 0.95,
                      transition: {
                        duration: shouldReduceMotion ? 0.01 : 0.22,
                        ease: EASE_EDITORIAL,
                      },
                    }
              }
              className="w-full h-full flex items-center justify-center"
            >
              <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
                <motion.div
                  key={currentItem.id}
                  custom={shouldReduceMotion ? 0 : slideDirection}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full h-full flex flex-col items-center justify-center max-w-6xl"
                >
                  {currentItem.type === 'photo' ? (
                    <motion.div
                      animate={{
                        scale: isZoomed ? 1.8 : 1,
                        x: isZoomed ? undefined : 0,
                        y: isZoomed ? undefined : 0,
                      }}
                      transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
                      drag={isZoomed}
                      dragConstraints={{ left: -260, right: 260, top: -180, bottom: 180 }}
                      dragElastic={0.12}
                      onDoubleClick={() => setIsZoomed((prev) => !prev)}
                      className={`max-h-full max-w-full flex items-center justify-center ${
                        isZoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
                      }`}
                    >
                      <img
                        src={currentItem.url}
                        alt={currentItem.title}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="max-h-[calc(100vh-14rem)] max-w-full object-contain select-none shadow-[0_28px_84px_-24px_rgba(0,0,0,0.88)]"
                      />
                    </motion.div>
                  ) : (
                    <ArchivalVideoPlayer item={currentItem} />
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {items.length > 1 && (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next media item"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full absolute right-5 top-1/2 -translate-y-1/2 liquid-glass-dark text-[#F5F2EC] hover:bg-[#9BC0E0] hover:text-[#1B232C] hover:border-[#9BC0E0] transition-colors duration-200 cursor-pointer z-20"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Bottom Caption & Filmstrip */}
          <div className="px-5 sm:px-8 py-4 border-t border-[#DCE8F4]/14 bg-[#182029]/92 shrink-0">
            <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-serif text-2xl sm:text-[28px] font-normal text-[#F5F2EC] leading-snug">
                  {currentItem.title}
                </h3>
                {currentItem.caption && (
                  <p className="mt-1 text-[15px] text-[#C8D3DE] leading-relaxed max-w-2xl">
                    {currentItem.caption}
                  </p>
                )}
                <p className="mt-1.5 text-[13px] text-[#AEBCC9] font-mono tabular-nums">
                  {currentItem.credit} · {formatEditorialDate(currentItem.capturedAt)}
                  {currentItem.cameraNote ? ` · ${currentItem.cameraNote}` : ''}
                </p>
              </div>

              {items.length > 1 && (
                <div
                  data-lenis-prevent
                  className="hidden sm:flex items-center gap-2 overflow-x-auto pb-0.5 shrink-0"
                  role="tablist"
                  aria-label="Media thumbnails"
                >
                  {items.map((item, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Jump to ${item.title}`}
                        onClick={() => navigateTo(idx)}
                        className={`relative w-14 h-10 rounded-[6px] overflow-hidden border transition-all duration-200 cursor-pointer shrink-0 ${
                          isCurrent
                            ? 'border-[#9BC0E0] opacity-100 scale-105'
                            : 'border-[#DCE8F4]/20 opacity-50 hover:opacity-85'
                        }`}
                      >
                        <img
                          src={item.posterUrl || item.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {item.type === 'video' && (
                          <span className="absolute inset-0 bg-[#121820]/45 flex items-center justify-center">
                            <Play className="w-3 h-3 text-[#F5F2EC]" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {items.length > 1 && (
                <div className="flex sm:hidden items-center justify-between gap-3 pt-2 border-t border-[#DCE8F4]/14">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-[#DCE8F4]/22 text-sm text-[#F5F2EC]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-[#DCE8F4]/22 text-sm text-[#F5F2EC]"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
