import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_EVENTS } from '../data/seedData';
import {
  buildMemoryJourneyEvents,
  computeHeroCompanionPose,
  computeParticleStreak,
  computeScrollJourneyCardPose,
  getEventAmbientPalette,
  lerpRgb,
} from './cinematic3d';

test('getEventAmbientPalette and lerpRgb map categories to archival tones and interpolate smoothly', () => {
  const sym = getEventAmbientPalette('Symposium');
  const exh = getEventAmbientPalette('Exhibition');
  const fallback = getEventAmbientPalette('Unknown Category');

  assert.equal(sym.primary.length, 3);
  assert.notDeepEqual(sym.primary, exh.primary);
  assert.deepEqual(fallback, getEventAmbientPalette(undefined));

  const mid = lerpRgb([100, 150, 200], [200, 150, 100], 0.5);
  assert.deepEqual(mid, [150, 150, 150]);
  assert.deepEqual(lerpRgb([10, 20, 30], [100, 200, 250], -2), [10, 20, 30]);
  assert.deepEqual(lerpRgb([10, 20, 30], [100, 200, 250], 3), [100, 200, 250]);
});

test('computeParticleStreak remains circular at rest and elongates smoothly by depth during fast scroll', () => {
  assert.equal(computeParticleStreak(0, 1), 1);
  assert.equal(computeParticleStreak(20, 1), 1);

  const farFast = computeParticleStreak(1600, 0.35);
  const nearFast = computeParticleStreak(1600, 1.0);
  assert.ok(farFast > 1 && nearFast > farFast, 'near particles streak more than far particles');
  assert.ok(nearFast <= 5, 'streak length stays tasteful and bounded');
});

test('buildMemoryJourneyEvents selects only published real events sorted chronologically oldest-first', () => {
  const journey = buildMemoryJourneyEvents(SEED_EVENTS, 6);
  assert.ok(journey.length >= 4 && journey.length <= 6);
  for (const evt of journey) {
    assert.equal(evt.status, 'published');
  }
  for (let i = 1; i < journey.length; i++) {
    assert.ok(
      journey[i - 1].date <= journey[i].date,
      'memory journey events flow chronologically'
    );
  }
  // Includes real founding 1998 event and 2026 conference
  assert.ok(journey.some((e) => e.date.startsWith('1998')));
  assert.ok(journey.some((e) => e.date.startsWith('2026')));
});

test('computeScrollJourneyCardPose positions active card forward, alternates upcoming cards in -Z, and fades passed cards', () => {
  const active = computeScrollJourneyCardPose(1, 1.0);
  assert.equal(active.isActive, true);
  assert.equal(active.isInteractive, true);
  assert.equal(active.translateX, 0);
  assert.equal(active.translateZ, 0);
  assert.equal(active.scale, 1);
  assert.equal(active.opacity, 1);

  const upcoming1 = computeScrollJourneyCardPose(2, 1.0);
  const upcoming2 = computeScrollJourneyCardPose(3, 1.0);
  assert.ok(upcoming1.translateZ < 0, 'upcoming card sits deeper in -Z space');
  assert.ok(upcoming2.translateZ < upcoming1.translateZ, 'further upcoming card sits deeper');
  assert.ok(upcoming1.scale < 1 && upcoming2.scale < upcoming1.scale);
  assert.ok(upcoming1.opacity > 0.5 && upcoming1.opacity < 1, 'upcoming card creates visible anticipation');
  assert.equal(Math.sign(upcoming1.translateX), -Math.sign(upcoming2.translateX), 'upcoming cards alternate horizontally');

  const passed = computeScrollJourneyCardPose(0, 1.0);
  assert.ok(passed.translateZ > 0, 'passed card glides past viewer');
  assert.equal(passed.opacity, 0, 'fully passed card dissolves cleanly');
  assert.equal(passed.isInteractive, false);
});

test('computeHeroCompanionPose gives distinct Z depths, parallax speeds, scroll drift, and respects reduced motion', () => {
  const prevRest = computeHeroCompanionPose('prev', 0, 0, 0, 1.2, 0, false);
  const nextRest = computeHeroCompanionPose('next', 0, 0, 0, 1.2, 0, false);
  assert.ok(nextRest.z > prevRest.z, 'foreground companion plate sits closer in Z than mid plate');

  const prevHover = computeHeroCompanionPose('prev', 0.4, -0.3, 1, 0, 0, false);
  const nextHover = computeHeroCompanionPose('next', 0.4, -0.3, 1, 0, 0, false);
  assert.ok(Math.abs(nextHover.x) > Math.abs(prevHover.x), 'closer plate moves faster with pointer');

  const scrolled = computeHeroCompanionPose('next', 0, 0, 0, 0, 0.8, false);
  assert.ok(scrolled.y < 0, 'companion plates drift gently upward on scroll');

  const reduced = computeHeroCompanionPose('next', 0, 0, 0, 2.5, 0, true);
  assert.equal(reduced.x, 0);
  assert.equal(reduced.y, 0);
});
