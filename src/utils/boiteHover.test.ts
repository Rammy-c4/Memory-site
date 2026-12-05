import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMagneticOffset,
  computePreviewTiltDeg,
  detectHoverEdge,
  resolveCursorMode,
} from './boiteHover';

test('detectHoverEdge identifies top, bottom, left, and right entry edges cleanly', () => {
  const pill = { left: 100, top: 20, width: 160, height: 44 };

  assert.equal(detectHoverEdge(180, 22, pill), 'top');
  assert.equal(detectHoverEdge(180, 62, pill), 'bottom');
  assert.equal(detectHoverEdge(104, 42, pill), 'left');
  assert.equal(detectHoverEdge(256, 42, pill), 'right');
});

test('detectHoverEdge handles square icon buttons symmetrically', () => {
  const circle = { left: 50, top: 50, width: 44, height: 44 };

  assert.equal(detectHoverEdge(72, 52, circle), 'top');
  assert.equal(detectHoverEdge(72, 92, circle), 'bottom');
  assert.equal(detectHoverEdge(52, 72, circle), 'left');
  assert.equal(detectHoverEdge(92, 72, circle), 'right');
});

test('detectHoverEdge falls back safely on zero-sized rects', () => {
  assert.equal(detectHoverEdge(10, 10, { left: 0, top: 0, width: 0, height: 0 }), 'bottom');
});

test('computeMagneticOffset clamps offsets within bounds and centers at zero', () => {
  const rect = { left: 100, top: 100, width: 200, height: 50 };

  assert.deepEqual(computeMagneticOffset(200, 125, rect, 6, 4), { x: 0, y: 0 });
  assert.deepEqual(computeMagneticOffset(350, 200, rect, 6, 4), { x: 6, y: 4 });
  assert.deepEqual(computeMagneticOffset(20, 40, rect, 6, 4), { x: -6, y: -4 });
});

test('computePreviewTiltDeg stays bounded under fast horizontal sweeps', () => {
  assert.equal(computePreviewTiltDeg(0, -2.5, 7), -2.5);
  assert.equal(computePreviewTiltDeg(200, -2.5, 7), 4.5);
  assert.equal(computePreviewTiltDeg(-200, -2.5, 7), -9.5);
});

test('resolveCursorMode prioritizes media lenses, supports control halo, and defaults to none', () => {
  assert.deepEqual(
    resolveCursorMode({ isMedia: true, isControl: true, label: 'OPEN EVENT' }),
    { mode: 'media', label: 'OPEN EVENT' }
  );
  assert.deepEqual(
    resolveCursorMode({ isMedia: true, isControl: false, label: '   ' }),
    { mode: 'media', label: 'VIEW MEMORY' }
  );
  assert.deepEqual(
    resolveCursorMode({ isMedia: false, isControl: true }),
    { mode: 'control', label: '' }
  );
  assert.deepEqual(
    resolveCursorMode({ isMedia: false, isControl: false }),
    { mode: 'none', label: '' }
  );
});
