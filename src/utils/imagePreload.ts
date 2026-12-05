import type { ArchiveEvent } from '../types/archive';

const loadedUrls = new Set<string>();
const inFlightUrls = new Map<string, Promise<void>>();

/**
 * Mark an image URL as decoded and available in browser memory so subsequent
 * mounts (e.g. navigating from a card into an Event Detail page) paint at
 * full opacity on frame 0 without a shimmer flash.
 */
export function markImageLoaded(url: string | undefined): void {
  if (!url) return;
  loadedUrls.add(url);
}

/**
 * Synchronously check whether an image URL has already finished loading or
 * preloading during the current session.
 */
export function isImageCached(url: string | undefined): boolean {
  if (!url) return false;
  return loadedUrls.has(url);
}

/**
 * Collect the highest-priority image URLs for an event (its cover photograph
 * followed by up to `maxGalleryCount` deduplicated gallery plate visuals).
 */
export function getEventPreloadUrls(
  event: Pick<ArchiveEvent, 'coverImageUrl' | 'media'>,
  maxGalleryCount = 2
): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];

  const pushUnique = (candidate?: string) => {
    const trimmed = candidate?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    urls.push(trimmed);
  };

  pushUnique(event.coverImageUrl);

  let galleryAdded = 0;
  for (const item of event.media) {
    if (galleryAdded >= maxGalleryCount) break;
    const visualUrl = item.type === 'video' ? item.posterUrl || item.url : item.url;
    if (visualUrl && !seen.has(visualUrl.trim())) {
      pushUnique(visualUrl);
      galleryAdded += 1;
    }
  }

  return urls;
}

/**
 * Warm an image off the critical render path and decode it into memory so
 * navigation or lightbox reveal never stalls on image decode.
 */
export function preloadImage(url: string | undefined): Promise<void> {
  const trimmed = url?.trim();
  if (!trimmed) return Promise.resolve();
  if (loadedUrls.has(trimmed)) return Promise.resolve();

  const existing = inFlightUrls.get(trimmed);
  if (existing) return existing;

  if (typeof Image === 'undefined') {
    loadedUrls.add(trimmed);
    return Promise.resolve();
  }

  const task = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    const finish = (markLoaded: boolean) => {
      if (markLoaded) {
        loadedUrls.add(trimmed);
      }
      inFlightUrls.delete(trimmed);
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = trimmed;
  });

  inFlightUrls.set(trimmed, task);
  return task;
}

/**
 * Preload an event's cover and leading gallery photographs on card hover/focus
 * so clicking into the Event Detail page feels instantaneous.
 */
export function preloadEventAssets(
  event: Pick<ArchiveEvent, 'coverImageUrl' | 'media'> | undefined,
  maxGalleryCount = 2
): void {
  if (!event) return;
  const urls = getEventPreloadUrls(event, maxGalleryCount);
  for (const url of urls) {
    void preloadImage(url);
  }
}

/**
 * Test helper to clear the module-level preload cache cleanly between assertions.
 */
export function resetImagePreloadCache(): void {
  loadedUrls.clear();
  inFlightUrls.clear();
}
