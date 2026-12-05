import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeActiveChapterIndex,
  computeCircularTrailItemPose,
  computeCircularTrailPhase,
  computeCurtainSlidePose,
  computeHighlightReelBeatPose,
} from './waltonScroll';

test('computeCircularTrailPhase transitions cleanly from intro beat to centered headline beat', () => {
  const start = computeCircularTrailPhase(0);
  const introPeak = computeCircularTrailPhase(0.2);
  const headingPeak = computeCircularTrailPhase(0.68);
  const end = computeCircularTrailPhase(1);

  assert.equal(start.introOpacity, 0);
  assert.ok(introPeak.introOpacity > 0.9, 'intro statement should be clearly visible in Beat 1');
  assert.equal(introPeak.headingOpacity, 0, 'heading should wait until Beat 2');
  assert.equal(headingPeak.introOpacity, 0, 'intro should dissolve cleanly before Beat 2 peak');
  assert.ok(headingPeak.headingOpacity > 0.95, 'heading should be fully visible in Beat 2');
  assert.equal(headingPeak.headingReveal, 1);
  assert.ok(end.orbitPresence > 0.9);
});

test('computeCircularTrailItemPose maintains a clear center headline zone during full orbit', () => {
  const total = 8;
  const vw = 1440;
  const vh = 900;

  for (const p of [0.45, 0.65, 0.8]) {
    for (let i = 0; i < total; i++) {
      const pose = computeCircularTrailItemPose(i, total, p, vw, vh);
      // Normalized elliptical distance from center must stay well outside the centered title box
      const normDist = Math.hypot(pose.x / 260, pose.y / 170);
      assert.ok(
        normDist >= 1.25,
        `item ${i} at p=${p} came too close to headline center (normDist=${normDist.toFixed(2)})`
      );
      assert.ok(pose.opacity > 0.5 && pose.opacity <= 1);
      assert.ok(pose.scale >= 0.7 && pose.scale <= 1.25);
      assert.equal(pose.interactive, true);
    }
  }
});

test('computeCircularTrailItemPose sweeps smoothly clockwise across scroll progress', () => {
  const a = computeCircularTrailItemPose(0, 6, 0.25, 1440, 900);
  const b = computeCircularTrailItemPose(0, 6, 0.65, 1440, 900);
  const movedDist = Math.hypot(b.x - a.x, b.y - a.y);
  assert.ok(movedDist > 180, `expected substantial orbital travel across scroll, got ${movedDist}`);

  const chip = computeCircularTrailItemPose(0, 6, 0.65, 1440, 900, { isAccentChip: true });
  assert.equal(chip.interactive, false);
});

test('computeCurtainSlidePose provides hold plateaus and non-overlapping caption fades during curtain glide', () => {
  const total = 4;

  for (const p of [0, 0.05]) {
    const s0Hold = computeCurtainSlidePose(0, total, p);
    const s1Wait = computeCurtainSlidePose(1, total, p);
    assert.equal(s0Hold.yPercent, 0);
    assert.equal(s0Hold.recedeScale, 1);
    assert.equal(s0Hold.captionOpacity, 1);
    assert.equal(s0Hold.isActive, true);
    assert.equal(s1Wait.yPercent, 100);
    assert.equal(s1Wait.captionOpacity, 0);
    assert.equal(s1Wait.isActive, false);
  }

  const midProgress = 0.62 / 3.2;
  const s0Mid = computeCurtainSlidePose(0, total, midProgress);
  const s1Mid = computeCurtainSlidePose(1, total, midProgress);
  assert.ok(s1Mid.yPercent > 45 && s1Mid.yPercent < 55, 'slide 1 should cross midline smoothly');
  assert.ok(s0Mid.recedeScale < 1 && s0Mid.dimOpacity > 0, 'slide 0 should gently recede and dim underneath');
  assert.equal(s0Mid.captionOpacity, 0, 'outgoing caption must clear before curtain slices across bottom band');
  assert.equal(s1Mid.captionOpacity, 0, 'incoming caption must stay hidden while curtain is mid-travel');

  for (let step = 0; step <= 100; step++) {
    const p = step / 100;
    const poses = Array.from({ length: total }, (_, idx) => computeCurtainSlidePose(idx, total, p));
    const visibleCaptions = poses.filter((pose) => pose.captionOpacity > 0.05);
    assert.ok(
      visibleCaptions.length <= 1,
      `at p=${p.toFixed(2)}, found ${visibleCaptions.length} simultaneous visible captions`
    );
  }

  const s3End = computeCurtainSlidePose(3, total, 1);
  assert.ok(Math.abs(s3End.yPercent) < 0.001);
  assert.equal(s3End.isActive, true);
  assert.equal(s3End.captionOpacity, 1);
});

test('computeHighlightReelBeatPose guarantees multi-speed parallax layers, single active beat, and zero copy overlap', () => {
  const total = 4;

  // At progress = 0: Beat 0 is cleanly settled, Beat 1 waits below stage
  const b0Start = computeHighlightReelBeatPose(0, total, 0);
  const b1Start = computeHighlightReelBeatPose(1, total, 0);
  assert.equal(b0Start.isActive, true);
  assert.equal(b0Start.focalOpacity, 1);
  assert.equal(b0Start.artifactOpacity, 1);
  assert.equal(b0Start.copyOpacity, 1);
  assert.equal(b1Start.isActive, false);
  assert.equal(b1Start.focalOpacity, 0);
  assert.equal(b1Start.copyOpacity, 0);
  assert.ok(b1Start.artifactY > b1Start.companionY, 'archival artifact layer must travel faster than companion photo');

  // Across the entire scroll range: exactly 1 active beat and <= 1 visible copy block
  for (let step = 0; step <= 100; step++) {
    const p = step / 100;
    const poses = Array.from({ length: total }, (_, idx) =>
      computeHighlightReelBeatPose(idx, total, p)
    );
    const activeCount = poses.filter((pose) => pose.isActive).length;
    assert.equal(activeCount, 1, `expected exactly 1 active beat at p=${p.toFixed(2)}`);

    const visibleCopy = poses.filter((pose) => pose.copyOpacity > 0.05);
    assert.ok(
      visibleCopy.length <= 1,
      `expected non-overlapping left copy at p=${p.toFixed(2)}, got ${visibleCopy.length}`
    );
  }

  // At progress = 1: Final beat settles crisply in center
  const bLast = computeHighlightReelBeatPose(total - 1, total, 1);
  assert.equal(bLast.isActive, true);
  assert.equal(bLast.focalOpacity, 1);
  assert.equal(bLast.copyOpacity, 1);
  assert.ok(Math.abs(bLast.focalRotateDeg) < 0.01);
});

test('computeActiveChapterIndex tracks scroll position and section progress accurately', () => {
  const tops = [0, 900, 3600, 6800, 8200];
  const totalH = 10000;
  const vh = 900;

  const atTop = computeActiveChapterIndex(0, tops, totalH, vh);
  assert.equal(atTop.activeIndex, 0);
  assert.equal(atTop.overallProgress, 0);

  const inOrbit = computeActiveChapterIndex(1800, tops, totalH, vh);
  assert.equal(inOrbit.activeIndex, 1);
  assert.ok(inOrbit.sectionProgress > 0.3 && inOrbit.sectionProgress < 0.6);

  const atEnd = computeActiveChapterIndex(9100, tops, totalH, vh);
  assert.equal(atEnd.activeIndex, 4);
  assert.equal(atEnd.overallProgress, 1);
});
