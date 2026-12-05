import { SEED_COLLECTIONS, SEED_EVENTS } from '../data/seedData';
import type {
  ArchiveEvent,
  CuratedCollection,
  EventFormValues,
  MediaItem,
  PublishStatus,
} from '../types/archive';
import {
  generateAccessionNumber,
  generateEventSlug,
  parseTagsInput,
} from '../utils/archiveLogic';

/**
 * Firebase-ready repository contract.
 * When Cloud Firestore, Firebase Storage, and Firebase Authentication are connected
 * in the next development phase, implement this interface with Firestore queries
 * (collection: 'events', subcollection/array: 'media', collection: 'collections')
 * and swap the exported singleton without modifying UI components.
 */
export interface ArchiveRepository {
  readonly mode: 'demo-local' | 'firebase';
  readonly storageConnected: boolean;
  readonly authConnected: boolean;

  listEvents(): Promise<ArchiveEvent[]>;
  listCollections(): Promise<CuratedCollection[]>;
  createEvent(input: EventFormValues): Promise<ArchiveEvent>;
  updateEvent(eventId: string, input: EventFormValues): Promise<ArchiveEvent>;
  setPublishStatus(eventId: string, status: PublishStatus): Promise<ArchiveEvent>;
  deleteEvent(eventId: string): Promise<void>;
  addMediaItem(eventId: string, item: Omit<MediaItem, 'id' | 'eventId'>): Promise<ArchiveEvent>;
  updateMediaItem(
    eventId: string,
    mediaId: string,
    patch: Partial<Pick<MediaItem, 'title' | 'caption' | 'credit'>>
  ): Promise<ArchiveEvent>;
  removeMediaItem(eventId: string, mediaId: string): Promise<ArchiveEvent>;
  setCoverImage(eventId: string, imageUrl: string, caption?: string): Promise<ArchiveEvent>;
  resetDemoData(): Promise<ArchiveEvent[]>;
}

const STORAGE_KEY = 'moments_archive_demo_events_v2';

function cloneSeed(): ArchiveEvent[] {
  return JSON.parse(JSON.stringify(SEED_EVENTS)) as ArchiveEvent[];
}

function readStoredEvents(): ArchiveEvent[] {
  if (typeof window === 'undefined') {
    return cloneSeed();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    const parsed = JSON.parse(raw) as ArchiveEvent[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : cloneSeed();
  } catch {
    return cloneSeed();
  }
}

function persistEvents(events: ArchiveEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

class DemoArchiveRepository implements ArchiveRepository {
  readonly mode = 'demo-local' as const;
  readonly storageConnected = false;
  readonly authConnected = false;

  private events: ArchiveEvent[] = readStoredEvents();

  async listEvents(): Promise<ArchiveEvent[]> {
    return [...this.events].sort((a, b) => b.date.localeCompare(a.date));
  }

  async listCollections(): Promise<CuratedCollection[]> {
    return [...SEED_COLLECTIONS];
  }

  async createEvent(input: EventFormValues): Promise<ArchiveEvent> {
    const now = new Date().toISOString();
    const existingSlugs = this.events.map((e) => e.slug);
    const id = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const slug = generateEventSlug(input.title, input.date, existingSlugs);
    const accessionNumber = generateAccessionNumber(input.date, this.events.length);

    const initialMedia: MediaItem = {
      id: `med-${Date.now()}-cover`,
      eventId: id,
      type: 'photo',
      title: input.title.trim(),
      caption: input.coverImageCaption.trim() || `Cover photograph from ${input.title.trim()}.`,
      credit: 'Archive Contributor',
      capturedAt: input.date,
      aspectRatio: '16:9',
      url: input.coverImageUrl,
    };

    const created: ArchiveEvent = {
      id,
      slug,
      accessionNumber,
      title: input.title.trim(),
      subtitle: input.subtitle.trim() || `${input.category} held at ${input.venue.trim()}.`,
      date: input.date.trim(),
      venue: input.venue.trim(),
      location: input.location.trim(),
      category: input.category,
      description: input.description.trim(),
      curatorialNote: input.curatorialNote.trim(),
      coverImageUrl: input.coverImageUrl,
      coverImageCaption:
        input.coverImageCaption.trim() || `Cover plate from ${input.title.trim()}.`,
      featured: input.featured,
      historical: input.historical,
      status: input.status,
      collectionIds: [],
      tags: parseTagsInput(input.tagsInput),
      media: [initialMedia],
      createdAt: now,
      updatedAt: now,
    };

    this.events = [created, ...this.events];
    persistEvents(this.events);
    return created;
  }

  async updateEvent(eventId: string, input: EventFormValues): Promise<ArchiveEvent> {
    const idx = this.events.findIndex((e) => e.id === eventId);
    if (idx === -1) {
      throw new Error('Event record not found.');
    }
    const existing = this.events[idx];
    const updated: ArchiveEvent = {
      ...existing,
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      date: input.date.trim(),
      venue: input.venue.trim(),
      location: input.location.trim(),
      category: input.category,
      description: input.description.trim(),
      curatorialNote: input.curatorialNote.trim(),
      coverImageUrl: input.coverImageUrl,
      coverImageCaption: input.coverImageCaption.trim(),
      featured: input.featured,
      historical: input.historical,
      status: input.status,
      tags: parseTagsInput(input.tagsInput),
      updatedAt: new Date().toISOString(),
    };

    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async setPublishStatus(eventId: string, status: PublishStatus): Promise<ArchiveEvent> {
    const existing = this.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new Error('Event record not found.');
    }
    const updated: ArchiveEvent = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async deleteEvent(eventId: string): Promise<void> {
    this.events = this.events.filter((e) => e.id !== eventId);
    persistEvents(this.events);
  }

  async addMediaItem(
    eventId: string,
    item: Omit<MediaItem, 'id' | 'eventId'>
  ): Promise<ArchiveEvent> {
    const existing = this.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new Error('Event record not found.');
    }
    const nextMedia: MediaItem = {
      ...item,
      id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      eventId,
    };
    const updated: ArchiveEvent = {
      ...existing,
      media: [...existing.media, nextMedia],
      updatedAt: new Date().toISOString(),
    };
    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async updateMediaItem(
    eventId: string,
    mediaId: string,
    patch: Partial<Pick<MediaItem, 'title' | 'caption' | 'credit'>>
  ): Promise<ArchiveEvent> {
    const existing = this.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new Error('Event record not found.');
    }
    const updated: ArchiveEvent = {
      ...existing,
      media: existing.media.map((m) => (m.id === mediaId ? { ...m, ...patch } : m)),
      updatedAt: new Date().toISOString(),
    };
    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async removeMediaItem(eventId: string, mediaId: string): Promise<ArchiveEvent> {
    const existing = this.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new Error('Event record not found.');
    }
    const updated: ArchiveEvent = {
      ...existing,
      media: existing.media.filter((m) => m.id !== mediaId),
      updatedAt: new Date().toISOString(),
    };
    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async setCoverImage(
    eventId: string,
    imageUrl: string,
    caption?: string
  ): Promise<ArchiveEvent> {
    const existing = this.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new Error('Event record not found.');
    }
    const updated: ArchiveEvent = {
      ...existing,
      coverImageUrl: imageUrl,
      coverImageCaption: caption ?? existing.coverImageCaption,
      updatedAt: new Date().toISOString(),
    };
    this.events = this.events.map((e) => (e.id === eventId ? updated : e));
    persistEvents(this.events);
    return updated;
  }

  async resetDemoData(): Promise<ArchiveEvent[]> {
    this.events = cloneSeed();
    persistEvents(this.events);
    return this.listEvents();
  }
}

export const archiveRepository: ArchiveRepository = new DemoArchiveRepository();
