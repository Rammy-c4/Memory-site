import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import type { MediaItem } from '../types/archive';
import { getPrefersReducedMotion } from '../animation/gsapConfig';
import { formatDuration } from '../utils/archiveLogic';
import { captureElementRect, type RectBox } from '../utils/motion';
import { ArchivalImage } from './ArchivalImage';
import { TiltedCard } from './reactbits';

interface VideoCinemaCardProps {
  media: MediaItem;
  eventTitle?: string;
  onOpen: (sourceRect?: RectBox) => void;
  onOpenEvent?: () => void;
}

/**
 * Chocolate darkroom screening card for Video Highlights.
 * Pairs a gentle 3D hover tilt (disabled on mobile) with smooth image zoom
 * and hover-only archival frame preview.
 */
export function VideoCinemaCard({
  media,
  eventTitle,
  onOpen,
  onOpenEvent,
}: VideoCinemaCardProps) {
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);

  const frames =
    media.reelFrames && media.reelFrames.length > 0
      ? media.reelFrames
      : [media.posterUrl || media.url];

  useEffect(() => {
    if (!isPreviewing || frames.length <= 1 || getPrefersReducedMotion()) {
      setFrameIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 1200);
    return () => window.clearInterval(timer);
  }, [isPreviewing, frames.length]);

  const activeImage = frames[frameIndex] || media.posterUrl || media.url;

  return (
    <div
      data-testid="video-cinema-card"
      data-video-preview={isPreviewing ? 'active' : 'idle'}
    >
      <TiltedCard intensity={0.78} sheenTone="dark">
        <button
          type="button"
          data-media-id={media.id}
          onMouseEnter={() => setIsPreviewing(true)}
          onMouseLeave={() => {
            setIsPreviewing(false);
            setFrameIndex(0);
          }}
          onFocus={() => setIsPreviewing(true)}
          onBlur={() => {
            setIsPreviewing(false);
            setFrameIndex(0);
          }}
          onClick={(e) => onOpen(captureElementRect(e.currentTarget))}
          aria-label={`Play video: ${media.title}`}
          className="group relative block w-full p-2.5 rounded-[24px] overflow-hidden glass-chocolate-panel hover:border-[#C6DFF4]/55 transition-colors duration-500 text-left cursor-pointer"
        >
          <div className="relative w-full aspect-video rounded-[15px] overflow-hidden bg-[#18100C]">
            <ArchivalImage
              src={activeImage}
              alt={media.title}
              skeletonTone="dark"
              className="w-full h-full"
              imgClassName="archive-media-zoom"
            />

            {/* Deep Espresso Scrim & Circular Play Medallion */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#160E0A]/78 via-[#160E0A]/18 to-[#160E0A]/14 group-hover:via-[#160E0A]/10 transition-colors duration-500 ease-out pointer-events-none flex items-center justify-center"
            >
              <span
                data-depth-overlay="true"
                className="w-16 h-16 rounded-full liquid-glass-dark text-[#FAF6EE] inline-flex items-center justify-center group-hover:bg-[#C6DFF4] group-hover:text-[#241812] group-hover:border-[#C6DFF4] group-hover:scale-105 transition-[background-color,color,border-color,box-shadow,scale] duration-450 ease-out"
              >
                <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
              </span>
            </div>

            {/* Hover Preview Frame Indicator */}
            {isPreviewing && frames.length > 1 && (
              <span className="absolute top-3.5 left-3.5 liquid-glass-dark inline-flex items-center px-3.5 py-1 rounded-full font-mono text-xs uppercase tracking-[0.1em] text-[#FAF6EE] pointer-events-none">
                Preview {frameIndex + 1}/{frames.length}
              </span>
            )}

            {/* Duration Pill */}
            <span
              data-depth-overlay="true"
              className="absolute bottom-3.5 right-3.5 px-3.5 py-1 rounded-full liquid-glass-dark text-[#FAF6EE] text-[13px] font-mono tabular-nums pointer-events-none"
            >
              {formatDuration(media.durationSeconds)}
            </span>
          </div>
        </button>
      </TiltedCard>

      <div className="mt-4 px-1 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-[26px] sm:text-[28px] font-normal text-[#FAF6EE] leading-snug">
          {media.title}
        </h3>
        {eventTitle && onOpenEvent && (
          <button
            type="button"
            onClick={onOpenEvent}
            className="font-mono text-[13px] sm:text-sm text-[#D7C9B8] hover:text-[#C6DFF4] transition-colors shrink-0 cursor-pointer"
          >
            {eventTitle}
          </button>
        )}
      </div>
    </div>
  );
}
