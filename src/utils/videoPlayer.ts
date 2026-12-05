export type VideoKeyboardAction =
  | 'toggle-play'
  | 'toggle-mute'
  | 'toggle-fullscreen'
  | 'seek-backward-5'
  | 'seek-forward-5'
  | 'seek-backward-10'
  | 'seek-forward-10'
  | 'volume-up'
  | 'volume-down';

export function clampVideoTime(seconds: number, duration: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  if (!Number.isFinite(duration) || duration <= 0) return seconds;
  return Math.min(seconds, duration);
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 1;
  return Math.max(0, Math.min(1, Number(volume.toFixed(2))));
}

export function computeProgressPercent(
  currentTime: number,
  duration: number
): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(currentTime) || currentTime <= 0) return 0;
  return Math.max(0, Math.min(100, (currentTime / duration) * 100));
}

export function computeBufferedPercent(
  bufferedEnd: number,
  duration: number
): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(bufferedEnd) || bufferedEnd <= 0) return 0;
  return Math.max(0, Math.min(100, (bufferedEnd / duration) * 100));
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function hasPlayableVideoSource(videoUrl?: string): boolean {
  if (!videoUrl) return false;
  const trimmed = videoUrl.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:video/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./')
  );
}

export function computeReelFrameIndex(
  elapsedSec: number,
  durationSec: number,
  frameCount: number
): number {
  if (frameCount <= 1) return 0;
  const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 1;
  const clamped = clampVideoTime(elapsedSec, safeDuration);
  const rawIndex = Math.floor((clamped / safeDuration) * frameCount);
  return Math.min(frameCount - 1, Math.max(0, rawIndex));
}

export function resolveVideoKeyboardAction(key: string): VideoKeyboardAction | null {
  switch (key) {
    case ' ':
    case 'k':
    case 'K':
      return 'toggle-play';
    case 'm':
    case 'M':
      return 'toggle-mute';
    case 'f':
    case 'F':
      return 'toggle-fullscreen';
    case 'ArrowLeft':
      return 'seek-backward-5';
    case 'ArrowRight':
      return 'seek-forward-5';
    case 'j':
    case 'J':
      return 'seek-backward-10';
    case 'l':
    case 'L':
      return 'seek-forward-10';
    case 'ArrowUp':
      return 'volume-up';
    case 'ArrowDown':
      return 'volume-down';
    default:
      return null;
  }
}
