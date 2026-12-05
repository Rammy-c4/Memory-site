import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GSAP_DURATION,
  GSAP_EASE,
  getLenisOptions,
  splitBlurTextSegments,
} from './gsapConfig.ts';

test('getLenisOptions configures single-ticker GSAP sync with autoRaf disabled', () => {
  const opts = getLenisOptions();
  assert.equal(opts.autoRaf, false);
  assert.equal(opts.smoothWheel, true);
  assert.equal(opts.orientation, 'vertical');
  assert.ok(opts.duration > 0.6 && opts.duration < 2);
  assert.ok(opts.easing(0) >= 0 && opts.easing(0) < 0.01);
  assert.equal(opts.easing(1), 1);
  assert.ok(opts.easing(0.5) > 0.5);
});

test('splitBlurTextSegments splits heading words and highlights optional accent word', () => {
  const tokens = splitBlurTextSegments('Recent Events', 'Events');
  assert.equal(tokens.length, 2);
  assert.deepEqual(
    tokens.map((t) => ({ text: t.text, isAccent: t.isAccent })),
    [
      { text: 'Recent', isAccent: false },
      { text: 'Events', isAccent: true },
    ]
  );

  const plain = splitBlurTextSegments('  Our   History  ');
  assert.equal(plain.length, 2);
  assert.equal(plain[0].text, 'Our');
  assert.equal(plain[1].text, 'History');
  assert.equal(plain[1].isAccent, false);
});

test('GSAP editorial timing and ease tokens remain bounded and consistent', () => {
  assert.equal(GSAP_EASE.editorial, 'power3.out');
  assert.equal(GSAP_EASE.cinematic, 'expo.out');
  assert.ok(GSAP_DURATION.fast < GSAP_DURATION.base);
  assert.ok(GSAP_DURATION.base < GSAP_DURATION.slow);
});
