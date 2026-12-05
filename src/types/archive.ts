export type EventCategory =
  | 'Symposium'
  | 'Exhibition'
  | 'Performance'
  | 'Workshop'
  | 'Recognition'
  | 'Field Study'
  | 'Milestone';

export type PublishStatus = 'published' | 'draft';

export type MediaType = 'photo' | 'video';

export interface MediaItem {
  id: string;
  eventId: string;
  type: MediaType;
  title: string;
  caption: string;
  credit: string;
  capturedAt: string;
  aspectRatio: '16:9' | '4:3' | '3:4';
  /** Local asset path or Firebase Storage download URL */
  url: string;
  /** Poster image for video highlights */
  posterUrl?: string;
  /** Native video file URL (when backed by Firebase Storage or uploaded file) */
  videoUrl?: string;
  /** Ordered stills used for demonstration video highlight reel playback when no external MP4 is attached */
  reelFrames?: string[];
  durationSeconds?: number;
  cameraNote?: string;
  /** Reserved for Firebase Storage integration */
  storagePath?: string;
}

export interface ArchiveEvent {
  id: string;
  slug: string;
  accessionNumber: string;
  title: string;
  subtitle: string;
  date: string; // ISO YYYY-MM-DD
  venue: string;
  location: string;
  category: EventCategory;
  description: string;
  curatorialNote: string;
  coverImageUrl: string;
  coverImageCaption: string;
  featured: boolean;
  historical: boolean;
  status: PublishStatus;
  collectionIds: string[];
  tags: string[];
  media: MediaItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CuratedCollection {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  eraLabel: string;
  coverImageUrl: string;
}

export interface ArchiveFilter {
  query: string;
  year: string; // 'all' or '2025'
  category: EventCategory | 'all';
  collectionId?: string;
  includeDrafts?: boolean;
}

export interface EventFormValues {
  title: string;
  subtitle: string;
  date: string;
  venue: string;
  location: string;
  category: EventCategory;
  description: string;
  curatorialNote: string;
  coverImageUrl: string;
  coverImageCaption: string;
  featured: boolean;
  historical: boolean;
  status: PublishStatus;
  tagsInput: string;
}

export type EventValidationErrors = Partial<Record<keyof EventFormValues, string>>;

export interface StagedUploadFile {
  id: string;
  fileName: string;
  mimeType: string;
  mediaType: MediaType;
  sizeBytes: number;
  previewUrl: string;
  caption: string;
  credit: string;
  status: 'staged' | 'unavailable';
  statusMessage?: string;
}

export type PublicRoute =
  | { view: 'home' }
  | { view: 'explore'; collectionId?: string; query?: string }
  | { view: 'story' }
  | { view: 'event'; slug: string }
  | { view: 'admin' };
