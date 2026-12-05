import type {
  ArchiveEvent,
  ArchiveFilter,
  EventCategory,
  EventFormValues,
  EventValidationErrors,
  MediaItem,
  PublicRoute,
} from '../types/archive';

/** Extract 4-digit year string from ISO date YYYY-MM-DD */
export function getEventYear(dateIso: string): string {
  const match = /^(\d{4})/.exec(dateIso.trim());
  return match ? match[1] : '';
}

/** Human-readable editorial date formatting, e.g. "16 October 2026" */
export function formatEditorialDate(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateIso;
  }
  const [year, month, day] = parts;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

/** Format duration in seconds as MM:SS */
export function formatDuration(seconds?: number): string {
  if (!seconds || seconds < 0 || !Number.isFinite(seconds)) {
    return '00:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Format bytes into clean KB/MB label */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Filter and sort events chronologically (newest first) */
export function filterEvents(events: ArchiveEvent[], filter: ArchiveFilter): ArchiveEvent[] {
  const normalizedQuery = filter.query.trim().toLowerCase();

  return events
    .filter((event) => {
      if (!filter.includeDrafts && event.status !== 'published') {
        return false;
      }
      if (filter.year && filter.year !== 'all' && getEventYear(event.date) !== filter.year) {
        return false;
      }
      if (filter.category && filter.category !== 'all' && event.category !== filter.category) {
        return false;
      }
      if (filter.collectionId && !event.collectionIds.includes(filter.collectionId)) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = [
          event.title,
          event.subtitle,
          event.venue,
          event.location,
          event.category,
          event.description,
          event.accessionNumber,
          getEventYear(event.date),
          ...event.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Sorted distinct years descending for filter bar */
export function getAvailableYears(events: ArchiveEvent[], includeDrafts = false): string[] {
  const yearSet = new Set<string>();
  for (const event of events) {
    if (!includeDrafts && event.status !== 'published') continue;
    const year = getEventYear(event.date);
    if (year) yearSet.add(year);
  }
  return Array.from(yearSet).sort((a, b) => b.localeCompare(a));
}

/** Sorted distinct categories present in the archive */
export function getAvailableCategories(
  events: ArchiveEvent[],
  includeDrafts = false
): EventCategory[] {
  const seen = new Set<EventCategory>();
  for (const event of events) {
    if (!includeDrafts && event.status !== 'published') continue;
    seen.add(event.category);
  }
  return Array.from(seen).sort();
}

/** Public published events sorted newest first */
export function getPublishedEvents(events: ArchiveEvent[]): ArchiveEvent[] {
  return events
    .filter((e) => e.status === 'published')
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Primary hero + secondary featured events */
export function getFeaturedEvents(events: ArchiveEvent[]): ArchiveEvent[] {
  const published = getPublishedEvents(events);
  const featured = published.filter((e) => e.featured);
  return featured.length > 0 ? featured : published.slice(0, 3);
}

/** Single slide inside the dynamic recent-photo hero gallery */
export interface HeroGallerySlide {
  id: string;
  imageUrl: string;
  alt: string;
  event: ArchiveEvent;
}

/**
 * Automatically build the hero recent-photo gallery from published events:
 * - Sort published events by date descending (newest first)
 * - Use each event's cover photograph as primary image
 * - If an event has no cover photograph, fall back to its first available gallery photograph
 * - Deduplicate photographs by normalized URL
 * - Include up to `limit` (default 8) unique photographs, each linked to its event
 */
export function buildHeroGallerySlides(
  events: ArchiveEvent[],
  limit = 8
): HeroGallerySlide[] {
  const publishedNewest = getPublishedEvents(events);
  const seenUrls = new Set<string>();
  const slides: HeroGallerySlide[] = [];

  for (const event of publishedNewest) {
    if (slides.length >= limit) break;

    let candidateUrl = event.coverImageUrl.trim();
    if (!candidateUrl) {
      const firstPhoto = event.media.find(
        (m) => m.type === 'photo' && m.url.trim().length > 0
      );
      const firstAnyMedia = event.media.find(
        (m) => (m.posterUrl || m.url || '').trim().length > 0
      );
      candidateUrl = (
        firstPhoto?.url ||
        firstAnyMedia?.posterUrl ||
        firstAnyMedia?.url ||
        ''
      ).trim();
    }

    if (!candidateUrl) continue;

    const normalizedKey = candidateUrl.toLowerCase();
    if (seenUrls.has(normalizedKey)) continue;

    seenUrls.add(normalizedKey);
    slides.push({
      id: `${event.id}::${normalizedKey}`,
      imageUrl: candidateUrl,
      alt: event.title,
      event,
    });
  }

  return slides;
}

/** Historical milestone events sorted oldest-to-newest for chronological storytelling */
export function getHistoricalEvents(events: ArchiveEvent[]): ArchiveEvent[] {
  return getPublishedEvents(events)
    .filter((e) => e.historical)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Recently added media plates across published events */
export interface RecentMemoryPlate {
  media: MediaItem;
  event: ArchiveEvent;
}

export function getRecentMemories(events: ArchiveEvent[], limit = 6): RecentMemoryPlate[] {
  const published = getPublishedEvents(events);
  const plates: RecentMemoryPlate[] = [];
  for (const event of published) {
    for (const media of event.media) {
      plates.push({ media, event });
    }
  }
  return plates
    .sort((a, b) => b.media.capturedAt.localeCompare(a.media.capturedAt))
    .slice(0, limit);
}

/** Generate a URL-safe unique slug from event title + date */
export function generateEventSlug(
  title: string,
  dateIso: string,
  existingSlugs: string[]
): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const year = getEventYear(dateIso);
  const initial = year && !base.endsWith(year) ? `${base}-${year}` : base || 'archived-event';

  if (!existingSlugs.includes(initial)) {
    return initial;
  }
  let suffix = 2;
  while (existingSlugs.includes(`${initial}-${suffix}`)) {
    suffix += 1;
  }
  return `${initial}-${suffix}`;
}

/** Generate a deterministic accession number for newly created events */
export function generateAccessionNumber(dateIso: string, existingCount: number): string {
  const year = getEventYear(dateIso) || '2026';
  const seq = String(existingCount + 1).padStart(3, '0');
  return `ARC-${year}-${seq}`;
}

/** Strict form validation — never silently substitutes fallback values */
export function validateEventInput(values: EventFormValues): EventValidationErrors {
  const errors: EventValidationErrors = {};

  if (!values.title.trim()) {
    errors.title = 'Event title is required.';
  } else if (values.title.trim().length < 4) {
    errors.title = 'Event title must be at least 4 characters.';
  }

  if (!values.date.trim()) {
    errors.date = 'Event date is required.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date.trim())) {
    errors.date = 'Use a valid date in YYYY-MM-DD format.';
  }

  if (!values.venue.trim()) {
    errors.venue = 'Location is required.';
  }

  if (!values.coverImageUrl.trim()) {
    errors.coverImageUrl = 'Please select a cover photograph.';
  }

  return errors;
}

/** Parse comma-separated tag input into clean deduplicated tags */
export function parseTagsInput(tagsInput: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tagsInput.split(',')) {
    const clean = raw.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

/** Wrap-around media viewer index navigation */
export function getNextMediaIndex(currentIndex: number, total: number): number {
  if (total <= 0) return 0;
  return (currentIndex + 1) % total;
}

export function getPrevMediaIndex(currentIndex: number, total: number): number {
  if (total <= 0) return 0;
  return (currentIndex - 1 + total) % total;
}

/** Parse window.location.hash into a strongly typed route */
export function parseHashRoute(hash: string): PublicRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) {
    return { view: 'home' };
  }
  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments[0] === 'admin') {
    return { view: 'admin' };
  }
  if (segments[0] === 'our-story') {
    return { view: 'story' };
  }
  if (segments[0] === 'explore') {
    const params = new URLSearchParams(queryPart ?? '');
    const collectionId = params.get('collection') || undefined;
    const query = params.get('q') || undefined;
    return { view: 'explore', collectionId, query };
  }
  if (segments[0] === 'event' && segments[1]) {
    return { view: 'event', slug: decodeURIComponent(segments[1]) };
  }
  return { view: 'home' };
}

/** Convert route object back to hash string */
export function serializeHashRoute(route: PublicRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'story':
      return '#/our-story';
    case 'explore': {
      const params = new URLSearchParams();
      if (route.collectionId) params.set('collection', route.collectionId);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `#/explore?${qs}` : '#/explore';
    }
    case 'event':
      return `#/event/${encodeURIComponent(route.slug)}`;
    case 'admin':
      return '#/admin';
  }
}

/** Build a shareable absolute URL for an event */
export function buildEventShareUrl(origin: string, pathname: string, slug: string): string {
  const normalizedOrigin = origin.replace(/\/$/, '');
  const normalizedPath = pathname || '/';
  return `${normalizedOrigin}${normalizedPath}#/event/${encodeURIComponent(slug)}`;
}
