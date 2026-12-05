import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_SCENE_ATMOSPHERES,
  computeHeroScrollExitPose,
  computeStoryScenePose,
  computeWaveChronicleFrame,
  evaluateChronicleWavePoint,
} from './cinematicScroll';

test('computeHeroScrollExitPose starts neutral, pitches smoothly on scroll, and zeroes out for reduced motion', () => {
  const start = computeHeroScrollExitPose(0, false);
  const mid = computeHeroScrollExitPose(0.5, false);
  const end = computeHeroScrollExitPose(1, false);
  const reduced = computeHeroScrollExitPose(0.8, true);

  assert.equal(start.frameRotateXDeg, 0);
  assert.equal(start.frameScale, 1);
  assert.equal(start.frameOpacity, 1);

  assert.ok(mid.frameRotateXDeg > 0 && mid.frameRotateXDeg < end.frameRotateXDeg);
  assert.ok(mid.frameScale < 1 && end.frameScale < mid.frameScale);
  assert.ok(end.printsSpreadY < 0 && end.headlineY < 0);

  assert.equal(reduced.frameRotateXDeg, 0);
  assert.equal(reduced.frameScale, 1);
  assert.equal(reduced.frameY, 0);
  assert.equal(reduced.frameOpacity, 1);
});

test('computeWaveChronicleFrame tracks SVG wave draw, bounded pulse coords, and single active pillar', () => {
  for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
    const frame = computeWaveChronicleFrame(progress, 5);
    const activePillars = frame.pillars.filter((p) => p.isActive);
    assert.equal(activePillars.length, 1, `exactly 1 active pillar at progress=${progress}`);
    assert.ok(frame.waveDrawProgress >= 0.06 && frame.waveDrawProgress <= 1);
    assert.ok(frame.pulseX >= 40 && frame.pulseX <= 960);
    assert.ok(frame.pulseY >= 60 && frame.pulseY <= 260);
  }

  const startFrame = computeWaveChronicleFrame(0, 5);
  const endFrame = computeWaveChronicleFrame(1, 5);
  assert.equal(startFrame.activePillarIndex, 0);
  assert.equal(endFrame.activePillarIndex, 4);

  const p0 = evaluateChronicleWavePoint(0);
  const p1 = evaluateChronicleWavePoint(1);
  assert.ok(p1.x > p0.x);
});

test('computeStoryScenePose enforces single active chapter, varied patterns, rolling numbers, and zero copy overlap', () => {
  const total = 5;
  const patterns = new Set<string>();
  for (let i = 0; i < total; i++) {
    patterns.add(computeStoryScenePose(i, total, 0.5).pattern);
  }
  assert.equal(patterns.size, 5, 'each of the 5 chapters uses a distinct transition pattern');

  // Verify single active scene and zero simultaneous high-opacity copy overlap across 40 samples
  for (let step = 0; step <= 40; step++) {
    const progress = step / 40;
    const poses = Array.from({ length: total }, (_, idx) =>
      computeStoryScenePose(idx, total, progress)
    );
    const activeCount = poses.filter((pose) => pose.isActive).length;
    assert.equal(activeCount, 1, `expected exactly 1 active scene at progress=${progress}`);

    const readableCopies = poses.filter((pose) => pose.copyOpacity > 0.35).length;
    assert.ok(
      readableCopies <= 1,
      `copy must never overlap between scenes (found ${readableCopies} at progress=${progress})`
    );
  }

  // Verify chapter 0 settles cleanly at progress=0 and rolls out upward near end
  const firstAtStart = computeStoryScenePose(0, total, 0);
  const firstAtEnd = computeStoryScenePose(0, total, 1);
  assert.equal(firstAtStart.isActive, true);
  assert.equal(firstAtStart.numberRollYPercent, 0);
  assert.equal(firstAtStart.copyOpacity, 1);
  assert.ok(firstAtEnd.numberRollYPercent < -90);
  assert.equal(firstAtEnd.copyOpacity, 0);

  // Verify 5 distinct warm ivory / chocolate / baby-blue atmospheres exist
  assert.equal(STORY_SCENE_ATMOSPHERES.length, 5);
});
