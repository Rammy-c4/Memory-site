import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampVideoTime,
  clampVolume,
  computeBufferedPercent,
  computeProgressPercent,
  computeReelFrameIndex,
  formatVideoTime,
  hasPlayableVideoSource,
  resolveVideoKeyboardAction,
} from './videoPlayer';

test('clampVideoTime constrains negative, NaN, and overflowing times safely', () => {
  assert.equal(clampVideoTime(-5, 120), 0);
  assert.equal(clampVideoTime(Number.NaN, 120), 0);
  assert.equal(clampVideoTime(45.5, 120), 45.5);
  assert.equal(clampVideoTime(200, 120), 120);
});

test('clampVolume keeps volume strictly within 0..1', () => {
  assert.equal(clampVolume(-0.2), 0);
  assert.equal(clampVolume(0.65), 0.65);
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(Number.NaN), 1);
});

test('computeProgressPercent and computeBufferedPercent compute bounded percentages', () => {
  assert.equal(computeProgressPercent(30, 120), 25);
  assert.equal(computeProgressPercent(150, 120), 100);
  assert.equal(computeProgressPercent(10, 0), 0);
  assert.equal(computeBufferedPercent(60, 120), 50);
  assert.equal(computeBufferedPercent(-10, 120), 0);
});

test('formatVideoTime formats seconds, minutes, and hours cleanly', () => {
  assert.equal(formatVideoTime(0), '0:00');
  assert.equal(formatVideoTime(65), '1:05');
  assert.equal(formatVideoTime(3661), '1:01:01');
  assert.equal(formatVideoTime(-3), '0:00');
  assert.equal(formatVideoTime(Number.NaN), '0:00');
});

test('hasPlayableVideoSource validates real video URLs without accepting empty strings', () => {
  assert.equal(hasPlayableVideoSource(undefined), false);
  assert.equal(hasPlayableVideoSource(''), false);
  assert.equal(hasPlayableVideoSource('   '), false);
  assert.equal(hasPlayableVideoSource('https://cdn.example.com/archive/film.mp4'), true);
  assert.equal(hasPlayableVideoSource('/videos/highlight.webm'), true);
  assert.equal(hasPlayableVideoSource('blob:http://localhost:3000/abc'), true);
});

test('computeReelFrameIndex maps playback progress deterministically to frame indices', () => {
  assert.equal(computeReelFrameIndex(0, 90, 3), 0);
  assert.equal(computeReelFrameIndex(35, 90, 3), 1);
  assert.equal(computeReelFrameIndex(89.9, 90, 3), 2);
  assert.equal(computeReelFrameIndex(90, 90, 3), 2);
  assert.equal(computeReelFrameIndex(10, 90, 1), 0);
});

test('resolveVideoKeyboardAction maps standard accessible video shortcuts', () => {
  assert.equal(resolveVideoKeyboardAction(' '), 'toggle-play');
  assert.equal(resolveVideoKeyboardAction('k'), 'toggle-play');
  assert.equal(resolveVideoKeyboardAction('m'), 'toggle-mute');
  assert.equal(resolveVideoKeyboardAction('f'), 'toggle-fullscreen');
  assert.equal(resolveVideoKeyboardAction('ArrowLeft'), 'seek-backward-5');
  assert.equal(resolveVideoKeyboardAction('ArrowRight'), 'seek-forward-5');
  assert.equal(resolveVideoKeyboardAction('j'), 'seek-backward-10');
  assert.equal(resolveVideoKeyboardAction('l'), 'seek-forward-10');
  assert.equal(resolveVideoKeyboardAction('ArrowUp'), 'volume-up');
  assert.equal(resolveVideoKeyboardAction('ArrowDown'), 'volume-down');
  assert.equal(resolveVideoKeyboardAction('Escape'), null);
});
