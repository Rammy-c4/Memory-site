import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEventPreloadUrls,
  isImageCached,
  markImageLoaded,
  preloadImage,
  resetImagePreloadCache,
} from './imagePreload';
import type { ArchiveEvent } from '../types/archive';

const sampleEvent: Pick<ArchiveEvent, 'coverImageUrl' | 'media'> = {
  coverImageUrl: '/img/cover.jpg',
  media: [
    {
      id: 'm1',
      eventId: 'e1',
      type: 'photo',
      title: 'Cover Duplicate',
      caption: '',
      url: '/img/cover.jpg',
      credit: 'Archive',
      capturedAt: '2026-10-16',
      aspectRatio: '16:9',
    },
    {
      id: 'm2',
      eventId: 'e1',
      type: 'photo',
      title: 'Gallery One',
      caption: '',
      url: '/img/gallery-1.jpg',
      credit: 'Archive',
      capturedAt: '2026-10-16',
      aspectRatio: '4:3',
    },
    {
      id: 'm3',
      eventId: 'e1',
      type: 'video',
      title: 'Keynote Film',
      caption: '',
      url: '/img/fallback.jpg',
      posterUrl: '/img/poster-1.jpg',
      credit: 'Archive',
      capturedAt: '2026-10-16',
      aspectRatio: '16:9',
    },
    {
      id: 'm4',
      eventId: 'e1',
      type: 'photo',
      title: 'Gallery Three',
      caption: '',
      url: '/img/gallery-3.jpg',
      credit: 'Archive',
      capturedAt: '2026-10-16',
      aspectRatio: '3:4',
    },
  ],
};

test('markImageLoaded and isImageCached track loaded URLs synchronously', () => {
  resetImagePreloadCache();
  assert.equal(isImageCached('/img/cover.jpg'), false);
  assert.equal(isImageCached(''), false);

  markImageLoaded('/img/cover.jpg');
  assert.equal(isImageCached('/img/cover.jpg'), true);
  assert.equal(isImageCached('/img/other.jpg'), false);
});

test('getEventPreloadUrls deduplicates cover and selects posterUrl for videos within limit', () => {
  const urls = getEventPreloadUrls(sampleEvent, 2);
  assert.deepEqual(urls, ['/img/cover.jpg', '/img/gallery-1.jpg', '/img/poster-1.jpg']);

  const coverOnly = getEventPreloadUrls(sampleEvent, 0);
  assert.deepEqual(coverOnly, ['/img/cover.jpg']);
});

test('preloadImage safely resolves and caches in headless Node environment', async () => {
  resetImagePreloadCache();
  await preloadImage('/img/preloaded.jpg');
  assert.equal(isImageCached('/img/preloaded.jpg'), true);

  await preloadImage('');
  assert.equal(isImageCached(''), false);
});
