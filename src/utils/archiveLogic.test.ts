import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_EVENTS } from '../data/seedData';
import {
  buildEventShareUrl,
  buildHeroGallerySlides,
  filterEvents,
  formatDuration,
  formatEditorialDate,
  generateEventSlug,
  getAvailableYears,
  getHistoricalEvents,
  getNextMediaIndex,
  getPrevMediaIndex,
  parseHashRoute,
  parseTagsInput,
  serializeHashRoute,
  validateEventInput,
} from './archiveLogic';

test('filterEvents excludes draft events from public queries by default', () => {
  const publicResults = filterEvents(SEED_EVENTS, {
    query: '',
    year: 'all',
    category: 'all',
  });
  assert.equal(publicResults.some((e) => e.status === 'draft'), false);

  const adminResults = filterEvents(SEED_EVENTS, {
    query: '',
    year: 'all',
    category: 'all',
    includeDrafts: true,
  });
  assert.equal(adminResults.some((e) => e.status === 'draft'), true);
});

test('filterEvents narrows by keyword, year, category, and collection', () => {
  const byQuery = filterEvents(SEED_EVENTS, {
    query: 'conference',
    year: 'all',
    category: 'all',
  });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].slug, 'annual-conference-2026');

  const byYear = filterEvents(SEED_EVENTS, {
    query: '',
    year: '2025',
    category: 'all',
  });
  assert.equal(byYear.length, 3);

  const byCategory = filterEvents(SEED_EVENTS, {
    query: '',
    year: 'all',
    category: 'Performance',
  });
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].category, 'Performance');

  const noMatch = filterEvents(SEED_EVENTS, {
    query: 'nonexistent-query-term',
    year: 'all',
    category: 'all',
  });
  assert.equal(noMatch.length, 0);
});

test('getAvailableYears returns sorted descending distinct years', () => {
  const years = getAvailableYears(SEED_EVENTS, false);
  assert.deepEqual(years, ['2026', '2025', '2024', '2012', '1998']);
});

test('getHistoricalEvents returns published historical events oldest-first', () => {
  const historical = getHistoricalEvents(SEED_EVENTS);
  assert.equal(historical.length, 2);
  assert.equal(historical[0].date.startsWith('1998'), true);
  assert.equal(historical[1].date.startsWith('2012'), true);
});

test('validateEventInput catches missing required fields and passes valid payload', () => {
  const emptyErrors = validateEventInput({
    title: '',
    subtitle: '',
    date: '',
    venue: '',
    location: '',
    category: 'Symposium',
    description: '',
    curatorialNote: '',
    coverImageUrl: '',
    coverImageCaption: '',
    featured: false,
    historical: false,
    status: 'draft',
    tagsInput: '',
  });
  assert.ok(emptyErrors.title);
  assert.ok(emptyErrors.date);
  assert.ok(emptyErrors.venue);
  assert.ok(emptyErrors.coverImageUrl);

  const validErrors = validateEventInput({
    title: 'Spring Architectural Forum',
    subtitle: 'Public keynote and exhibition',
    date: '2026-04-12',
    venue: 'North Gallery',
    location: 'Main Wing',
    category: 'Symposium',
    description: 'An evening lecture examining timber restoration and public gathering spaces.',
    curatorialNote: 'Photographed on 35mm.',
    coverImageUrl: '/src/assets/images/test.jpg',
    coverImageCaption: 'Keynote hall',
    featured: false,
    historical: false,
    status: 'published',
    tagsInput: 'lecture, timber',
  });
  assert.deepEqual(validErrors, {});
});

test('generateEventSlug deduplicates colliding slugs', () => {
  const first = generateEventSlug('Winter Colloquium', '2026-12-01', []);
  assert.equal(first, 'winter-colloquium-2026');

  const second = generateEventSlug('Winter Colloquium', '2026-12-01', [
    'winter-colloquium-2026',
  ]);
  assert.equal(second, 'winter-colloquium-2026-2');
});

test('media viewer wrap-around navigation math handles boundaries', () => {
  assert.equal(getNextMediaIndex(0, 4), 1);
  assert.equal(getNextMediaIndex(3, 4), 0);
  assert.equal(getPrevMediaIndex(0, 4), 3);
  assert.equal(getPrevMediaIndex(2, 4), 1);
});

test('hash routing and share URL builders round-trip cleanly', () => {
  assert.deepEqual(parseHashRoute('#/'), { view: 'home' });
  assert.deepEqual(parseHashRoute('#/our-story'), { view: 'story' });
  assert.deepEqual(parseHashRoute('#/explore?collection=col-gatherings'), {
    view: 'explore',
    collectionId: 'col-gatherings',
    query: undefined,
  });
  assert.deepEqual(parseHashRoute('#/explore?q=courtyard'), {
    view: 'explore',
    collectionId: undefined,
    query: 'courtyard',
  });
  assert.deepEqual(parseHashRoute('#/event/autumn-public-symposium-2026'), {
    view: 'event',
    slug: 'autumn-public-symposium-2026',
  });
  assert.deepEqual(parseHashRoute('#/admin'), { view: 'admin' });

  assert.equal(serializeHashRoute({ view: 'story' }), '#/our-story');
  assert.equal(
    serializeHashRoute({ view: 'explore', query: 'symposium' }),
    '#/explore?q=symposium'
  );
  assert.equal(
    serializeHashRoute({ view: 'event', slug: 'autumn-public-symposium-2026' }),
    '#/event/autumn-public-symposium-2026'
  );
  assert.equal(
    buildEventShareUrl('https://moments.example', '/', 'autumn-public-symposium-2026'),
    'https://moments.example/#/event/autumn-public-symposium-2026'
  );
});

test('formatters and tag parser produce expected output', () => {
  assert.equal(formatEditorialDate('2026-10-16'), '16 October 2026');
  assert.equal(formatDuration(108), '01:48');
  assert.deepEqual(parseTagsInput(' Keynote, Civic Space, keynote , '), [
    'keynote',
    'civic space',
  ]);
});

test('buildHeroGallerySlides selects newest published events, falls back to gallery photo, deduplicates, and caps at 8', () => {
  const defaultSlides = buildHeroGallerySlides(SEED_EVENTS, 8);
  assert.equal(defaultSlides.length, 8);
  assert.equal(defaultSlides[0].event.slug, 'annual-conference-2026');
  assert.equal(defaultSlides[1].event.slug, 'annual-photography-exhibition-2025');
  assert.equal(defaultSlides.some((s) => s.event.status === 'draft'), false);

  // Verify fallback to first gallery image when coverImageUrl is empty & deduplication
  const synthetic = [
    {
      ...SEED_EVENTS[0],
      id: 's-new-fallback',
      slug: 'new-fallback-2027',
      date: '2027-02-10',
      coverImageUrl: '',
      media: [
        {
          ...SEED_EVENTS[0].media[0],
          id: 'm-fb-1',
          url: '/img/unique-fallback.jpg',
        },
      ],
    },
    {
      ...SEED_EVENTS[1],
      id: 's-dup-cover',
      slug: 'dup-cover-2027',
      date: '2027-01-15',
      coverImageUrl: '/img/unique-fallback.jpg',
    },
    {
      ...SEED_EVENTS[2],
      id: 's-no-images',
      slug: 'no-images-2027',
      date: '2027-01-01',
      coverImageUrl: '',
      media: [],
    },
    ...SEED_EVENTS,
  ];

  const slides = buildHeroGallerySlides(synthetic, 8);
  assert.equal(slides.length, 8);
  assert.equal(slides[0].event.slug, 'new-fallback-2027');
  assert.equal(slides[0].imageUrl, '/img/unique-fallback.jpg');
  // Duplicate URL and imageless event must be skipped
  assert.equal(slides.some((s) => s.event.slug === 'dup-cover-2027'), false);
  assert.equal(slides.some((s) => s.event.slug === 'no-images-2027'), false);
  const uniqueUrls = new Set(slides.map((s) => s.imageUrl));
  assert.equal(uniqueUrls.size, slides.length);
});

