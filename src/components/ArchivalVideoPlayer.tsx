import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GSAP_EASE,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { MediaItem } from '../types/archive';
import {
  clampVideoTime,
  clampVolume,
  computeBufferedPercent,
  computeProgressPercent,
  computeReelFrameIndex,
  formatVideoTime,
  hasPlayableVideoSource,
  resolveVideoKeyboardAction,
} from '../utils/videoPlayer';

interface ArchivalVideoPlayerProps {
  item: MediaItem;
}

const CONTROLS_HIDE_DELAY_MS = 2600;

/**
 * Custom, accessible HTML5 video player tailored to ADWORDS moments.
 * Uses native <video> whenever item.videoUrl is present (no autoplay with sound),
 * and gracefully plays archival reel frames when a seed item has no external MP4 yet.
 */
export function ArchivalVideoPlayer({ item }: ArchivalVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const reelImageRef = useRef<HTMLImageElement | null>(null);

  const hasRealVideo = hasPlayableVideoSource(item.videoUrl);
  const posterUrl = item.posterUrl || item.url;
  const reelFrames =
    item.reelFrames && item.reelFrames.length > 0 ? item.reelFrames : [posterUrl];

  const [useReelFallback, setUseReelFallback] = useState(!hasRealVideo);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(item.durationSeconds ?? 60);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const activeNativeMode = hasRealVideo && !useReelFallback;

  useEffect(() => {
    setUseReelFallback(!hasRealVideo);
    setIsPlaying(false);
    setHasStarted(false);
    setIsBuffering(false);
    setErrorMessage(null);
    setCurrentTime(0);
    setDuration(item.durationSeconds ?? 60);
    setBufferedEnd(0);
    setControlsVisible(true);
  }, [item.id, item.durationSeconds, hasRealVideo]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const fsEl = document.fullscreenElement;
      setIsFullscreen(Boolean(fsEl && containerRef.current && fsEl === containerRef.current));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const revealControls = useCallback(
    (scheduleHide = true) => {
      setControlsVisible(true);
      clearHideTimer();
      if (scheduleHide && isPlaying && !isDraggingSeek && !errorMessage) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, CONTROLS_HIDE_DELAY_MS);
      }
    },
    [clearHideTimer, isPlaying, isDraggingSeek, errorMessage]
  );

  useEffect(() => {
    if (!isPlaying || isDraggingSeek || errorMessage) {
      clearHideTimer();
      setControlsVisible(true);
      return;
    }
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, CONTROLS_HIDE_DELAY_MS);
    return clearHideTimer;
  }, [isPlaying, isDraggingSeek, errorMessage, clearHideTimer]);

  useEffect(() => {
    if (activeNativeMode || !isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.2;
        if (next >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
    }, 200);
    return () => window.clearInterval(interval);
  }, [activeNativeMode, isPlaying, duration]);

  const activeReelIndex = computeReelFrameIndex(
    currentTime,
    duration,
    reelFrames.length
  );
  const activeReelSrc = reelFrames[activeReelIndex] || posterUrl;

  useEffect(() => {
    if (activeNativeMode || !reelImageRef.current || getPrefersReducedMotion()) return;
    gsap.fromTo(
      reelImageRef.current,
      { opacity: 0.72, scale: 1.03 },
      {
        opacity: 1,
        scale: isPlaying ? 1.04 : 1,
        duration: 0.62,
        ease: GSAP_EASE.editorial,
        overwrite: 'auto',
      }
    );
  }, [activeNativeMode, activeReelIndex, isPlaying]);

  const togglePlay = useCallback(() => {
    setErrorMessage(null);
    revealControls(true);

    if (activeNativeMode) {
      const video = videoRef.current;
      if (!video) return;
      if (video.paused || video.ended) {
        if (video.ended) {
          video.currentTime = 0;
        }
        setHasStarted(true);
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setErrorMessage('Unable to start video playback. Press retry to try again.');
          });
        }
      } else {
        video.pause();
      }
      return;
    }

    setHasStarted(true);
    setIsPlaying((prev) => {
      if (!prev && currentTime >= duration - 0.15) {
        setCurrentTime(0);
      }
      return !prev;
    });
  }, [activeNativeMode, currentTime, duration, revealControls]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const clamped = clampVideoTime(targetSeconds, duration);
      setCurrentTime(clamped);
      if (activeNativeMode && videoRef.current) {
        videoRef.current.currentTime = clamped;
      }
      revealControls(true);
    },
    [activeNativeMode, duration, revealControls]
  );

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const base =
        activeNativeMode && videoRef.current
          ? videoRef.current.currentTime
          : currentTime;
      seekTo(base + deltaSeconds);
    },
    [activeNativeMode, currentTime, seekTo]
  );

  const applyVolume = useCallback(
    (nextVol: number) => {
      const clamped = clampVolume(nextVol);
      setVolume(clamped);
      const nextMuted = clamped === 0;
      setIsMuted(nextMuted);
      if (activeNativeMode && videoRef.current) {
        videoRef.current.volume = clamped;
        videoRef.current.muted = nextMuted;
      }
      revealControls(true);
    },
    [activeNativeMode, revealControls]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      setVolume(0.7);
      if (activeNativeMode && videoRef.current) {
        videoRef.current.volume = 0.7;
      }
    }
    if (activeNativeMode && videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
    revealControls(true);
  }, [activeNativeMode, isMuted, volume, revealControls]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    revealControls(true);

    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else if (typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => {
        // Ignore if blocked by embedded iframe permissions
      });
    }
  }, [revealControls]);

  const handleRetry = useCallback(() => {
    setErrorMessage(null);
    setUseReelFallback(false);
    setIsBuffering(true);
    setRetryKey((k) => k + 1);
    window.setTimeout(() => {
      const video = videoRef.current;
      if (video) {
        video.load();
        void video.play().catch(() => {
          setIsBuffering(false);
        });
      }
    }, 60);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        if (target.getAttribute('type') === 'range' && e.key.startsWith('Arrow')) {
          return;
        }
      }

      const action = resolveVideoKeyboardAction(e.key);
      if (!action) return;

      if ((action === 'seek-backward-5' || action === 'seek-forward-5') && e.shiftKey) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      switch (action) {
        case 'toggle-play':
          togglePlay();
          break;
        case 'toggle-mute':
          toggleMute();
          break;
        case 'toggle-fullscreen':
          toggleFullscreen();
          break;
        case 'seek-backward-5':
          seekBy(-5);
          break;
        case 'seek-forward-5':
          seekBy(5);
          break;
        case 'seek-backward-10':
          seekBy(-10);
          break;
        case 'seek-forward-10':
          seekBy(10);
          break;
        case 'volume-up':
          applyVolume((isMuted ? 0 : volume) + 0.1);
          break;
        case 'volume-down':
          applyVolume((isMuted ? 0 : volume) - 0.1);
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    togglePlay,
    toggleMute,
    toggleFullscreen,
    seekBy,
    applyVolume,
    isMuted,
    volume,
  ]);

  const updateSeekFromClientX = useCallback(
    (clientX: number) => {
      const bar = progressBarRef.current;
      if (!bar || duration <= 0) return;
      const rect = bar.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      seekTo(ratio * duration);
    },
    [duration, seekTo]
  );

  const handleProgressPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSeek(true);
    updateSeekFromClientX(e.clientX);
  };

  const handleProgressPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeek) return;
    updateSeekFromClientX(e.clientX);
  };

  const handleProgressPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeek) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingSeek(false);
  };

  const progressPercent = computeProgressPercent(currentTime, duration);
  const bufferedPercent = activeNativeMode
    ? computeBufferedPercent(bufferedEnd, duration)
    : 100;
  const effectiveVolume = isMuted ? 0 : volume;

  return (
    <div
      ref={containerRef}
      data-testid="archival-video-player"
      data-player-mode={activeNativeMode ? 'html5-video' : 'archival-reel'}
      data-playing={isPlaying ? 'true' : 'false'}
      data-muted={isMuted ? 'true' : 'false'}
      data-controls-visible={controlsVisible ? 'true' : 'false'}
      onPointerMove={() => revealControls(true)}
      onPointerLeave={() => {
        if (isPlaying && !isDraggingSeek) {
          setControlsVisible(false);
        }
      }}
      onFocusCapture={() => revealControls(false)}
      className="relative w-full max-w-5xl aspect-video rounded-[24px] bg-[#151C24] border border-[#DCE8F4]/18 overflow-hidden shadow-[0_32px_90px_-28px_rgba(0,0,0,0.88)] select-none"
    >
      {activeNativeMode ? (
        <video
          key={`${item.id}-${retryKey}`}
          ref={videoRef}
          src={item.videoUrl}
          poster={posterUrl}
          preload="metadata"
          playsInline
          muted={isMuted}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
            vid.volume = volume;
            vid.muted = isMuted;
            setIsBuffering(false);
          }}
          onTimeUpdate={(e) => {
            if (!isDraggingSeek) {
              setCurrentTime(e.currentTarget.currentTime);
            }
          }}
          onProgress={(e) => {
            const vid = e.currentTarget;
            if (vid.buffered.length > 0) {
              setBufferedEnd(vid.buffered.end(vid.buffered.length - 1));
            }
          }}
          onPlay={() => {
            setIsPlaying(true);
            setHasStarted(true);
            setErrorMessage(null);
          }}
          onPause={() => {
            setIsPlaying(false);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setControlsVisible(true);
          }}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          onError={() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setErrorMessage('The video stream could not be loaded.');
          }}
          className="w-full h-full object-contain bg-[#151C24]"
        />
      ) : (
        <div className="relative w-full h-full overflow-hidden bg-[#151C24]">
          <img
            ref={reelImageRef}
            src={hasStarted ? activeReelSrc : posterUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#121820]/82 via-transparent to-[#121820]/26 pointer-events-none"
          />
        </div>
      )}

      {/* Top Subtle Status Pills */}
      <div
        className={`absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-3 pointer-events-none transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="liquid-glass-dark inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F2EC]/90">
          <span className="w-1.5 h-1.5 rounded-full bg-[#9BC0E0]" aria-hidden="true" />
          <span>{activeNativeMode ? 'Archival Film' : 'Archival Reel'}</span>
        </span>

        {!activeNativeMode && reelFrames.length > 1 && (
          <span className="liquid-glass-dark px-3.5 py-1.5 rounded-full font-mono text-[11px] text-[#C8D3DE] tabular-nums">
            Frame {activeReelIndex + 1} / {reelFrames.length}
          </span>
        )}
      </div>

      {/* Center Play/Pause Surface */}
      {!errorMessage && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer group focus:outline-none"
        >
          <span
            className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full liquid-glass-dark flex items-center justify-center text-[#F5F2EC] transition-all duration-300 group-hover:bg-[#9BC0E0] group-hover:text-[#1B232C] group-hover:border-[#9BC0E0] group-hover:scale-105 ${
              isPlaying && !controlsVisible
                ? 'opacity-0 scale-90 pointer-events-none'
                : isPlaying
                  ? 'opacity-85 group-hover:opacity-100'
                  : 'opacity-100 scale-100'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7" aria-hidden="true" />
            ) : (
              <Play className="w-7 h-7 ml-1" aria-hidden="true" />
            )}
          </span>
        </button>
      )}

      {/* Buffering Indicator */}
      {isBuffering && !errorMessage && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#121820]/45 pointer-events-none"
        >
          <div className="liquid-glass-dark px-4 py-2.5 rounded-full inline-flex items-center gap-2.5 text-xs font-mono text-[#F5F2EC]">
            <Loader2 className="w-4 h-4 text-[#9BC0E0] animate-spin" aria-hidden="true" />
            <span>Buffering…</span>
          </div>
        </div>
      )}

      {/* Error Recovery */}
      {errorMessage && (
        <div
          role="alert"
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#151C24]/92 p-6 text-center"
        >
          <div className="max-w-md space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#1E2834] border border-[#9BC0E0]/40 text-[#B9D4EC] mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-serif text-xl text-[#F5F2EC]">Video playback unavailable</p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#C8D3DE] leading-relaxed">
                {errorMessage}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#9BC0E0] text-[#1B232C] text-xs font-medium hover:bg-[#B9D4EC] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Retry video
              </button>
              {reelFrames.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setUseReelFallback(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full liquid-glass-dark text-[#F5F2EC] text-xs font-medium hover:text-[#B9D4EC] transition-colors cursor-pointer"
                >
                  View archival stills
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Auto-Hiding Control Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 px-3.5 sm:px-5 pb-3.5 sm:pb-4 pt-10 bg-gradient-to-t from-[#121820]/95 via-[#121820]/70 to-transparent transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          controlsVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <div className="liquid-glass-dark rounded-2xl px-4 py-3 space-y-2.5">
          {/* Interactive Timeline Seek Bar */}
          <div className="relative flex items-center h-5">
            <div
              ref={progressBarRef}
              onPointerDown={handleProgressPointerDown}
              onPointerMove={handleProgressPointerMove}
              onPointerUp={handleProgressPointerUp}
              onPointerCancel={handleProgressPointerUp}
              className="relative w-full h-5 flex items-center cursor-pointer group/seek touch-none"
            >
              <div className="relative w-full h-1.5 group-hover/seek:h-2 rounded-full bg-[#DCE8F4]/18 overflow-hidden transition-[height] duration-200">
                <div
                  aria-hidden="true"
                  style={{ width: `${bufferedPercent}%` }}
                  className="absolute inset-y-0 left-0 bg-[#DCE8F4]/30"
                />
                <div
                  aria-hidden="true"
                  style={{ width: `${progressPercent}%` }}
                  className="absolute inset-y-0 left-0 bg-[#9BC0E0]"
                />
              </div>

              <span
                aria-hidden="true"
                style={{ left: `${progressPercent}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#F5F2EC] border-2 border-[#9BC0E0] shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover/seek:scale-115 pointer-events-none"
              />
            </div>

            <input
              type="range"
              aria-label="Seek video timeline"
              min={0}
              max={Math.max(duration, 1)}
              step={0.5}
              value={Math.min(currentTime, duration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="sr-only focus:not-sr-only focus:absolute focus:inset-0 focus:w-full focus:opacity-0 cursor-pointer"
            />
          </div>

          {/* Bottom Controls Row */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause playback' : 'Play playback'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#9BC0E0] text-[#1B232C] hover:bg-[#B9D4EC] active:scale-95 transition-colors duration-200 cursor-pointer shrink-0"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>

              <span
                data-testid="video-time-display"
                className="font-mono text-xs sm:text-[13px] text-[#F5F2EC]/92 tabular-nums whitespace-nowrap"
              >
                {formatVideoTime(currentTime)}
                <span className="text-[#F5F2EC]/40 mx-1">/</span>
                <span className="text-[#C8D3DE]">{formatVideoTime(duration)}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted || effectiveVolume === 0 ? 'Unmute audio' : 'Mute audio'}
                aria-pressed={isMuted || effectiveVolume === 0}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-[#F5F2EC]/90 hover:text-[#B9D4EC] hover:bg-[#DCE8F4]/10 transition-colors cursor-pointer"
              >
                {isMuted || effectiveVolume === 0 ? (
                  <VolumeX className="w-4.5 h-4.5" aria-hidden="true" />
                ) : effectiveVolume < 0.5 ? (
                  <Volume1 className="w-4.5 h-4.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4.5 h-4.5" aria-hidden="true" />
                )}
              </button>

              <div className="hidden sm:flex items-center w-20 md:w-24">
                <input
                  type="range"
                  aria-label="Volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={effectiveVolume}
                  onChange={(e) => applyVolume(Number(e.target.value))}
                  className="w-full h-1.5 accent-[#9BC0E0] cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-pressed={isFullscreen}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-[#F5F2EC]/90 hover:text-[#B9D4EC] hover:bg-[#DCE8F4]/10 transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="w-4.5 h-4.5" aria-hidden="true" />
                ) : (
                  <Maximize className="w-4.5 h-4.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
