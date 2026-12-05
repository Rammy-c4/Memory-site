import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compute3DRouteTransition,
  computeCardTilt,
  computeFlipDelta,
  computeHeroParallax,
  computeMagneticOffset,
  getCircularDelta,
  getRouteTransitionDirection,
  getShelfSlotStyle,
  getSlideDirection,
  wrapIndex,
} from './motion';

test('getSlideDirection returns natural forward and backward directions including wrap-around', () => {
  assert.equal(getSlideDirection(0, 1, 5), 1);
  assert.equal(getSlideDirection(2, 4, 5), 1);
  assert.equal(getSlideDirection(4, 0, 5), 1);
  assert.equal(getSlideDirection(3, 2, 5), -1);
  assert.equal(getSlideDirection(0, 4, 5), -1);
  assert.equal(getSlideDirection(0, 0, 1), 1);
});

test('wrapIndex normalizes positive, negative, and zero totals cleanly', () => {
  assert.equal(wrapIndex(0, 8), 0);
  assert.equal(wrapIndex(8, 8), 0);
  assert.equal(wrapIndex(-1, 8), 7);
  assert.equal(wrapIndex(-9, 8), 7);
  assert.equal(wrapIndex(3, 0), 0);
});

test('getCircularDelta chooses shortest signed distance across the shelf loop', () => {
  assert.equal(getCircularDelta(0, 0, 8), 0);
  assert.equal(getCircularDelta(1, 0, 8), 1);
  assert.equal(getCircularDelta(7, 0, 8), -1);
  assert.equal(getCircularDelta(6, 0, 8), -2);
  assert.equal(getCircularDelta(0, 7, 8), 1);
  assert.equal(getCircularDelta(4, 0, 8), 4);
  assert.equal(getCircularDelta(0, 0, 1), 0);
});

test('getShelfSlotStyle elevates active slot and recedes neighbouring slots with depth cues', () => {
  const center = getShelfSlotStyle(0, false);
  const right1 = getShelfSlotStyle(1, false);
  const left1 = getShelfSlotStyle(-1, false);
  const right2 = getShelfSlotStyle(2, false);
  const far = getShelfSlotStyle(4, false);

  assert.equal(center.isActive, true);
  assert.ok(center.scale > 1);
  assert.equal(center.blurPx, 0);
  assert.equal(center.rotateY, 0);
  assert.ok(center.zIndex > right1.zIndex);
  assert.ok(center.yPx < right1.yPx);
  assert.equal(right1.xPercent, -left1.xPercent);
  assert.equal(right1.rotateY, -left1.rotateY);
  assert.ok(right1.scale > right2.scale);
  assert.ok(right1.opacity > right2.opacity);
  assert.ok(right2.blurPx > right1.blurPx);
  assert.equal(far.isVisible, false);
  assert.equal(far.opacity, 0);

  const compactOuter = getShelfSlotStyle(2, true);
  assert.equal(compactOuter.isVisible, false);
  assert.equal(compactOuter.opacity, 0);
});

test('computeFlipDelta produces accurate center translation and clamped scale ratios', () => {
  const delta = computeFlipDelta(
    { left: 100, top: 200, width: 300, height: 200 },
    { left: 200, top: 100, width: 900, height: 600 }
  );

  // Origin center (250, 300) - Target center (650, 400) = (-400, -100)
  assert.equal(delta.x, -400);
  assert.equal(delta.y, -100);
  assert.ok(Math.abs(delta.scaleX - 1 / 3) < 0.001);
  assert.ok(Math.abs(delta.scaleY - 1 / 3) < 0.001);

  // Tiny origin scales are safely clamped above minimum threshold
  const clamped = computeFlipDelta(
    { left: 0, top: 0, width: 10, height: 10 },
    { left: 0, top: 0, width: 1000, height: 1000 }
  );
  assert.equal(clamped.scaleX, 0.12);
  assert.equal(clamped.scaleY, 0.12);
});

test('computeHeroParallax returns zeroed equilibrium, distinct layer speeds, and safe clamping', () => {
  const center = computeHeroParallax(0, 0);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.photoX, 0);
  assert.equal(center.contentX, 0);
  assert.equal(center.spotXPercent, 50);
  assert.equal(center.spotYPercent, 50);

  const rightBottom = computeHeroParallax(0.5, 0.5);
  // Photo moves opposite foreground layers for natural depth separation
  assert.ok(rightBottom.photoX < 0);
  assert.ok(rightBottom.midFrameX > 0);
  assert.ok(rightBottom.contentX > rightBottom.midFrameX);
  assert.ok(rightBottom.rotateY > 0);
  assert.ok(rightBottom.rotateX < 0);
  assert.equal(rightBottom.spotXPercent, 100);
  assert.equal(rightBottom.spotYPercent, 100);

  // Out-of-range pointer coordinates are safely clamped to [-0.5, 0.5]
  const clamped = computeHeroParallax(4, -3);
  const edge = computeHeroParallax(0.5, -0.5);
  assert.deepEqual(clamped, edge);
  assert.ok(rightBottom.glareXPercent < 50);
  assert.ok(rightBottom.glareAngleDeg > center.glareAngleDeg);
});

test('computeCardTilt computes bounded 3D card tilt and counter-parallax', () => {
  const rest = computeCardTilt(0, 0);
  assert.equal(rest.rotateX, 0);
  assert.equal(rest.rotateY, 0);
  assert.equal(rest.sheenXPercent, 50);

  const corner = computeCardTilt(0.5, -0.5, 1);
  assert.ok(corner.rotateX > 0);
  assert.ok(corner.rotateY > 0);
  assert.ok(corner.mediaX < 0);
  assert.ok(corner.mediaY > 0);
  assert.equal(corner.sheenXPercent, 100);
  assert.equal(corner.sheenYPercent, 0);
});

test('computeMagneticOffset pulls smoothly inside radius and returns zero outside', () => {
  assert.deepEqual(computeMagneticOffset(0, 0, 100, 6), { x: 0, y: 0 });
  assert.deepEqual(computeMagneticOffset(120, 0, 100, 6), { x: 0, y: 0 });

  const near = computeMagneticOffset(20, 0, 100, 6);
  const far = computeMagneticOffset(70, 0, 100, 6);
  assert.ok(near.x > 0 && near.x <= 6);
  assert.ok(near.x > far.x);
  assert.equal(near.y, 0);
});

test('getRouteTransitionDirection returns forward for deeper routes and reverse when returning', () => {
  assert.equal(getRouteTransitionDirection('home', 'explore'), 1);
  assert.equal(getRouteTransitionDirection('home', 'event'), 1);
  assert.equal(getRouteTransitionDirection('explore', 'event'), 1);
  assert.equal(getRouteTransitionDirection('event', 'home'), -1);
  assert.equal(getRouteTransitionDirection('event', 'explore'), -1);
  assert.equal(getRouteTransitionDirection('story', 'home'), -1);
});

test('compute3DRouteTransition mirrors forward/back 3D depth and respects reduced motion', () => {
  const forward = compute3DRouteTransition(1, false);
  const backward = compute3DRouteTransition(-1, false);
  const reduced = compute3DRouteTransition(1, true);

  assert.ok(forward.fromX > 0);
  assert.equal(backward.fromX, -forward.fromX);
  assert.equal(backward.fromRotateY, -forward.fromRotateY);
  assert.ok(Math.abs(forward.fromRotateY) <= 4);
  assert.ok(forward.fromScale > 0.95 && forward.fromScale < 1);
  assert.notEqual(forward.transformOrigin, backward.transformOrigin);

  assert.equal(reduced.fromX, 0);
  assert.equal(reduced.fromRotateY, 0);
  assert.equal(reduced.fromScale, 1);
  assert.equal(reduced.duration, 0);
});

test('lerpStep, dtLerpFactor, and isPointerSettled converge smoothly across frame rates', async () => {
  const { lerpStep, dtLerpFactor, isPointerSettled } = await import('./motion');
  let x60 = 0;
  for (let i = 0; i < 36; i++) {
    x60 = lerpStep(x60, 0.5, dtLerpFactor(12, 1 / 60));
  }
  let x20 = 0;
  for (let i = 0; i < 12; i++) {
    x20 = lerpStep(x20, 0.5, dtLerpFactor(12, 1 / 20));
  }
  assert.ok(Math.abs(x60 - x20) < 0.001, '60fps and 20fps converge identically over 0.6s');
  assert.equal(isPointerSettled(x60, 0.5, 0, 0, 0.001), true);
  assert.equal(isPointerSettled(0, 0.5, 0, 0, 0.001), false);
  assert.equal(dtLerpFactor(0, 0.016), 0);
  assert.equal(dtLerpFactor(12, -1), 0);
  assert.equal(dtLerpFactor(12, 10), dtLerpFactor(12, 0.05));
});

test('computeDepthCardOffsets creates opposing background photo and foreground overlay depth', async () => {
  const { computeDepthCardOffsets } = await import('./motion');
  const rest = computeDepthCardOffsets(0, 0, 0.85);
  assert.equal(rest.rotateX, 0);
  assert.equal(rest.rotateY, 0);
  assert.equal(rest.mediaX, 0);
  assert.equal(rest.overlayX, 0);
  assert.equal(rest.sheenXPercent, 50);

  const corner = computeDepthCardOffsets(0.5, 0.5, 0.85);
  assert.ok(corner.mediaX < 0, 'background photo drifts opposite cursor');
  assert.ok(corner.overlayX > 0, 'foreground overlay drifts gently toward cursor');
  assert.ok(Math.abs(corner.rotateX) <= 5, 'tilt stays tasteful and bounded');
  assert.ok(Math.abs(corner.rotateY) <= 5, 'tilt stays tasteful and bounded');
  assert.equal(corner.sheenXPercent, 100);
  assert.equal(corner.sheenYPercent, 100);
});

test('stepSpring is frame-rate-independent, critically damped (no overshoot), and slower on leave than enter', async () => {
  const { stepSpring, isSpringAtRest, HOVER_SPRING_PRESETS } = await import('./motion');

  // 1. Frame-rate invariance: 60fps vs 25fps over 0.4s match tightly
  let s60 = { value: 0, velocity: 0 };
  let maxVal = 0;
  for (let i = 0; i < 24; i++) {
    s60 = stepSpring(s60, 1, 1 / 60, HOVER_SPRING_PRESETS.cardPresenceEnter);
    if (s60.value > maxVal) maxVal = s60.value;
  }
  let s25 = { value: 0, velocity: 0 };
  for (let i = 0; i < 10; i++) {
    s25 = stepSpring(s25, 1, 1 / 25, HOVER_SPRING_PRESETS.cardPresenceEnter);
  }
  assert.ok(Math.abs(s60.value - s25.value) < 0.005, '60fps and 25fps spring trajectories match');
  assert.ok(maxVal <= 1.001, 'critically damped spring never overshoots target');

  // 2. Smooth acceleration from zero (first frame moves gently, no abrupt snap)
  const firstFrame = stepSpring({ value: 0, velocity: 0 }, 1, 1 / 60, HOVER_SPRING_PRESETS.cardPresenceEnter);
  assert.ok(firstFrame.value > 0 && firstFrame.value < 0.04, 'first 16ms frame accelerates gently without snapping');

  // 3. Leave settles more gently (slower) than enter over identical 200ms window
  let enterVal = { value: 0, velocity: 0 };
  let leaveVal = { value: 1, velocity: 0 };
  for (let i = 0; i < 12; i++) {
    enterVal = stepSpring(enterVal, 1, 1 / 60, HOVER_SPRING_PRESETS.cardTiltEnter);
    leaveVal = stepSpring(leaveVal, 0, 1 / 60, HOVER_SPRING_PRESETS.cardTiltLeave);
  }
  const enterProgress = enterVal.value;
  const leaveProgress = 1 - leaveVal.value;
  assert.ok(enterProgress > leaveProgress, 'enter responds faster than gentle settling leave');

  // 4. Mid-flight reversal preserves continuous velocity without resetting to zero
  const reversing = stepSpring(leaveVal, 1, 1 / 60, HOVER_SPRING_PRESETS.cardTiltEnter);
  assert.ok(Math.abs(reversing.value - leaveVal.value) < 0.06, 're-entering mid-settlement transitions smoothly');

  // 5. Converges cleanly to rest
  let settling = { value: 1, velocity: 0 };
  for (let i = 0; i < 120; i++) {
    settling = stepSpring(settling, 0, 1 / 60, HOVER_SPRING_PRESETS.cardTiltLeave);
  }
  assert.equal(isSpringAtRest(settling, 0, HOVER_SPRING_PRESETS.cardTiltLeave.precision), true);
});

test('computeSplitDepthCardOffsets decouples tilt plane from zero-jump light coordinates', async () => {
  const { computeSplitDepthCardOffsets } = await import('./motion');
  // Card enters at right-top edge: light seeds at cursor (0.4, -0.4) while tilt starts smoothly at (0, 0)
  const entry = computeSplitDepthCardOffsets(0, 0, 0.4, -0.4, 0.85);
  assert.equal(entry.rotateX, 0);
  assert.equal(entry.rotateY, 0);
  assert.equal(entry.mediaX, 0);
  assert.equal(entry.sheenXPercent, 90);
  assert.equal(entry.sheenYPercent, 10);
});
