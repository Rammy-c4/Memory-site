import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSeamlessTransitionMotion,
  getSeamlessDirection,
  getSeamlessNavOrder,
  shouldRunSeamlessTransition,
} from './pageTransition';

test('getSeamlessNavOrder mirrors the left-to-right navigation bar order', () => {
  assert.equal(getSeamlessNavOrder('home'), 0);
  assert.equal(getSeamlessNavOrder('explore'), 1);
  assert.equal(getSeamlessNavOrder('story'), 2);
  assert.equal(getSeamlessNavOrder('event'), 3);
  assert.equal(getSeamlessNavOrder('admin'), 4);
});

test('getSeamlessDirection flows forward (+1) from Home to Explore/Story and mirrors (-1) returning', () => {
  assert.equal(getSeamlessDirection({ view: 'home' }, { view: 'explore' }), 1);
  assert.equal(getSeamlessDirection({ view: 'home' }, { view: 'story' }), 1);
  assert.equal(getSeamlessDirection({ view: 'explore' }, { view: 'story' }), 1);
  assert.equal(getSeamlessDirection({ view: 'story' }, { view: 'home' }), -1);
  assert.equal(getSeamlessDirection({ view: 'explore' }, { view: 'home' }), -1);
  assert.equal(
    getSeamlessDirection(
      { view: 'event', slug: 'annual-conference-2026' },
      { view: 'explore' }
    ),
    -1
  );
});

test('shouldRunSeamlessTransition gates reduced motion, admin routes, and identical routes', () => {
  assert.equal(
    shouldRunSeamlessTransition({ view: 'home' }, { view: 'explore' }, false),
    true
  );
  assert.equal(
    shouldRunSeamlessTransition({ view: 'home' }, { view: 'story' }, false),
    true
  );
  assert.equal(
    shouldRunSeamlessTransition({ view: 'home' }, { view: 'explore' }, true),
    false
  );
  assert.equal(
    shouldRunSeamlessTransition({ view: 'home' }, { view: 'admin' }, false),
    false
  );
  assert.equal(
    shouldRunSeamlessTransition({ view: 'admin' }, { view: 'home' }, false),
    false
  );
  assert.equal(
    shouldRunSeamlessTransition({ view: 'explore' }, { view: 'explore' }, false),
    false
  );
});

test('computeSeamlessTransitionMotion mirrors clip-path reveal and parallax axes cleanly and zeroes out for reduced motion', () => {
  const forward = computeSeamlessTransitionMotion(1, false);
  const reverse = computeSeamlessTransitionMotion(-1, false);

  assert.equal(forward.direction, 1);
  assert.ok(forward.exitXvw < 0, 'outgoing page glides left on forward nav');
  assert.ok(forward.enterFromXvw > 0, 'incoming page enters from right on forward nav');
  assert.equal(forward.enterFromClipPath, 'inset(0% 0% 0% 100%)');
  assert.equal(forward.enterToClipPath, 'inset(0% 0% 0% 0%)');
  assert.ok(forward.exitScale < 1 && forward.enterFromScale > 1);
  assert.ok(forward.exitDurationSec > 0 && forward.enterDurationSec > 0);

  assert.equal(reverse.exitXvw, -forward.exitXvw);
  assert.equal(reverse.enterFromXvw, -forward.enterFromXvw);
  assert.equal(reverse.enterFromClipPath, 'inset(0% 100% 0% 0%)');
  assert.equal(reverse.enterToClipPath, 'inset(0% 0% 0% 0%)');

  const reduced = computeSeamlessTransitionMotion(1, true);
  assert.equal(reduced.exitXvw, 0);
  assert.equal(reduced.enterFromXvw, 0);
  assert.equal(reduced.enterFromClipPath, 'inset(0% 0% 0% 0%)');
  assert.equal(reduced.exitDurationSec, 0);
  assert.equal(reduced.enterDurationSec, 0);
});
