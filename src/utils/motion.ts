/**
 * Shared editorial motion language for ADWORDS moments.
 * Prioritises smooth, deliberate deceleration, blur-rise entrances,
 * layered shelf depth, and bidirectional FLIP image transitions.
 */

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
export const EASE_SMOOTH = [0.16, 1, 0.3, 1] as const;

export const DURATION = {
  fast: 0.22,
  base: 0.38,
  slow: 0.58,
  image: 0.72,
} as const;

export const VIEWPORT_REVEAL = {
  once: true,
  amount: 0.1,
} as const;

export const pageTransitionVariants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION.base,
      ease: EASE_EDITORIAL,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.16,
      ease: EASE_SMOOTH,
    },
  },
};

/**
 * Blur-rise entrance for cards and media plates: rises gently while
 * transitioning from soft focus into sharp clarity.
 */
export const cardRevealVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    filter: 'blur(5px)',
  },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.56,
      delay: Math.min(index * 0.065, 0.28),
      ease: EASE_EDITORIAL,
    },
  }),
};

/**
 * Blur-rise entrance for section headings and editorial display titles.
 */
export const headingBlurRiseVariants = {
  hidden: {
    opacity: 0,
    y: 14,
    filter: 'blur(6px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.54,
      ease: EASE_EDITORIAL,
    },
  },
};

export interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface EventTransitionOrigin {
  slug: string;
  imageUrl: string;
  title: string;
  rect: RectBox;
}

export interface FlipDelta {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Compute natural directional slide (-1 left, +1 right) between two viewer indices
 * with wrap-around awareness.
 */
export function getSlideDirection(
  prevIndex: number,
  nextIndex: number,
  total: number
): 1 | -1 {
  if (total <= 1 || prevIndex === nextIndex) return 1;
  if (prevIndex === total - 1 && nextIndex === 0) return 1;
  if (prevIndex === 0 && nextIndex === total - 1) return -1;
  return nextIndex > prevIndex ? 1 : -1;
}

/**
 * Capture an element's viewport bounding box for natural open/close image transitions.
 */
export function captureElementRect(el: HTMLElement | null): RectBox | undefined {
  if (!el || typeof window === 'undefined') return undefined;
  const imgContainer = el.querySelector('[data-card-cover]') ?? el;
  const rect = imgContainer.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return undefined;
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Capture an event card's viewport bounding box for card-to-detail expansion.
 */
export function captureCardOrigin(
  el: HTMLElement | null,
  slug: string,
  imageUrl: string,
  title: string
): EventTransitionOrigin | undefined {
  const rect = captureElementRect(el);
  if (!rect) return undefined;
  return {
    slug,
    imageUrl,
    title,
    rect,
  };
}

/**
 * Compute center-anchored FLIP transform delta from an origin box to a target stage box.
 * Used for opening and reverse-closing photos into the full-screen media viewer.
 */
export function computeFlipDelta(origin: RectBox, target: RectBox): FlipDelta {
  const safeTargetW = Math.max(target.width, 1);
  const safeTargetH = Math.max(target.height, 1);
  const originCenterX = origin.left + origin.width / 2;
  const originCenterY = origin.top + origin.height / 2;
  const targetCenterX = target.left + safeTargetW / 2;
  const targetCenterY = target.top + safeTargetH / 2;

  return {
    x: originCenterX - targetCenterX,
    y: originCenterY - targetCenterY,
    scaleX: Math.max(0.12, Math.min(1.5, origin.width / safeTargetW)),
    scaleY: Math.max(0.12, Math.min(1.5, origin.height / safeTargetH)),
  };
}

export interface ShelfSlotStyle {
  delta: number;
  xPercent: number;
  yPx: number;
  scale: number;
  rotateY: number;
  blurPx: number;
  opacity: number;
  zIndex: number;
  isVisible: boolean;
  isActive: boolean;
}

/**
 * Safely wrap an arbitrary integer index into [0, total - 1].
 */
export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

/**
 * Shortest signed circular slot distance from activeIndex to item index.
 * Positive values sit to the right of center; negative values sit to the left.
 */
export function getCircularDelta(
  index: number,
  activeIndex: number,
  total: number
): number {
  if (total <= 1) return 0;
  const safeActive = wrapIndex(activeIndex, total);
  const safeIndex = wrapIndex(index, total);
  let delta = safeIndex - safeActive;
  const half = total / 2;
  if (delta > half) {
    delta -= total;
  } else if (delta <= -half) {
    delta += total;
  }
  return delta;
}

/**
 * Compute deterministic horizontal archive shelf position, scale, elevation,
 * gentle perspective angle, subtle depth-of-field blur, and stacking order.
 */
export function getShelfSlotStyle(
  delta: number,
  isCompact: boolean
): ShelfSlotStyle {
  const abs = Math.abs(delta);
  const sign = delta === 0 ? 0 : delta > 0 ? 1 : -1;
  const maxVisible = isCompact ? 1 : 3;

  if (delta === 0) {
    return {
      delta: 0,
      xPercent: 0,
      yPx: isCompact ? -10 : -18,
      scale: isCompact ? 1.01 : 1.04,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
      zIndex: 30,
      isVisible: true,
      isActive: true,
    };
  }

  if (abs === 1) {
    return {
      delta,
      xPercent: sign * (isCompact ? 84 : 88),
      yPx: isCompact ? 16 : 22,
      scale: isCompact ? 0.78 : 0.76,
      rotateY: isCompact ? 0 : -sign * 7,
      blurPx: isCompact ? 0 : 0.6,
      opacity: isCompact ? 0.76 : 0.86,
      zIndex: 20,
      isVisible: true,
      isActive: false,
    };
  }

  if (abs === 2) {
    return {
      delta,
      xPercent: sign * 154,
      yPx: 38,
      scale: 0.6,
      rotateY: -sign * 11,
      blurPx: 1.4,
      opacity: isCompact ? 0 : 0.54,
      zIndex: 12,
      isVisible: abs <= maxVisible,
      isActive: false,
    };
  }

  if (abs === 3) {
    return {
      delta,
      xPercent: sign * 208,
      yPx: 50,
      scale: 0.48,
      rotateY: -sign * 14,
      blurPx: 2.2,
      opacity: isCompact ? 0 : 0.24,
      zIndex: 6,
      isVisible: abs <= maxVisible,
      isActive: false,
    };
  }

  return {
    delta,
    xPercent: sign * (isCompact ? 150 : 248),
    yPx: 58,
    scale: 0.42,
    rotateY: -sign * 14,
    blurPx: 2.5,
    opacity: 0,
    zIndex: 1,
    isVisible: false,
    isActive: false,
  };
}

export interface HeroParallaxState {
  rotateX: number;
  rotateY: number;
  photoX: number;
  photoY: number;
  midFrameX: number;
  midFrameY: number;
  contentX: number;
  contentY: number;
  spotXPercent: number;
  spotYPercent: number;
  glareXPercent: number;
  glareYPercent: number;
  glareAngleDeg: number;
}

/**
 * Compute smooth, expressive yet controlled multi-layer 3D parallax,
 * subtle perspective tilt, diffused spotlight, and angled specular glass reflection
 * from normalized pointer offsets nx, ny in [-0.5, 0.5].
 */
export function computeHeroParallax(nx: number, ny: number): HeroParallaxState {
  const cx = Math.max(-0.5, Math.min(0.5, Number.isFinite(nx) ? nx : 0));
  const cy = Math.max(-0.5, Math.min(0.5, Number.isFinite(ny) ? ny : 0));

  return {
    rotateX: Number((-cy * 5.6).toFixed(3)),
    rotateY: Number((cx * 6.4).toFixed(3)),
    photoX: Number((-cx * 26).toFixed(2)),
    photoY: Number((-cy * 16).toFixed(2)),
    midFrameX: Number((cx * 10).toFixed(2)),
    midFrameY: Number((cy * 6).toFixed(2)),
    contentX: Number((cx * 16).toFixed(2)),
    contentY: Number((cy * 9.5).toFixed(2)),
    spotXPercent: Number(((cx + 0.5) * 100).toFixed(2)),
    spotYPercent: Number(((cy + 0.5) * 100).toFixed(2)),
    glareXPercent: Number(((0.5 - cx * 0.85) * 100).toFixed(2)),
    glareYPercent: Number(((0.5 - cy * 0.85) * 100).toFixed(2)),
    glareAngleDeg: Number((118 + cx * 32 - cy * 18).toFixed(2)),
  };
}

export interface CardTiltState {
  rotateX: number;
  rotateY: number;
  mediaX: number;
  mediaY: number;
  sheenXPercent: number;
  sheenYPercent: number;
}

/**
 * Compute bounded 3D card tilt, subtle inner photograph counter-parallax,
 * and soft surface sheen position from normalized pointer offsets nx, ny in [-0.5, 0.5].
 */
export function computeCardTilt(
  nx: number,
  ny: number,
  intensity = 1
): CardTiltState {
  const cx = Math.max(-0.5, Math.min(0.5, Number.isFinite(nx) ? nx : 0));
  const cy = Math.max(-0.5, Math.min(0.5, Number.isFinite(ny) ? ny : 0));
  const scale = Math.max(0.25, Math.min(1.5, Number.isFinite(intensity) ? intensity : 1));

  return {
    rotateX: Number((-cy * 7.5 * scale).toFixed(3)),
    rotateY: Number((cx * 8.5 * scale).toFixed(3)),
    mediaX: Number((-cx * 11 * scale).toFixed(2)),
    mediaY: Number((-cy * 8 * scale).toFixed(2)),
    sheenXPercent: Number(((cx + 0.5) * 100).toFixed(2)),
    sheenYPercent: Number(((cy + 0.5) * 100).toFixed(2)),
  };
}

export interface MagneticOffset {
  x: number;
  y: number;
}

/**
 * Compute a gentle magnetic shift toward a cursor offset (dx, dy) within `radius`.
 * Smoothly falls off with distance and stays strictly bounded within `maxShift`.
 */
export function computeMagneticOffset(
  dx: number,
  dy: number,
  radius = 96,
  maxShift = 6
): MagneticOffset {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || radius <= 0 || maxShift <= 0) {
    return { x: 0, y: 0 };
  }
  const dist = Math.hypot(dx, dy);
  if (dist === 0 || dist >= radius) {
    return { x: 0, y: 0 };
  }
  const falloff = 1 - dist / radius;
  const strength = falloff * falloff;
  return {
    x: Number(((dx / dist) * maxShift * strength).toFixed(2)),
    y: Number(((dy / dist) * maxShift * strength).toFixed(2)),
  };
}

export type RouteViewKind = 'home' | 'explore' | 'story' | 'event' | 'admin';

const ROUTE_DEPTH_ORDER: Record<RouteViewKind, number> = {
  home: 0,
  explore: 1,
  story: 2,
  event: 3,
  admin: 4,
};

/**
 * Determine natural directional flow (+1 forward/deeper, -1 backward/returning)
 * when moving between archive views so forward and browser-back transitions mirror each other.
 */
export function getRouteTransitionDirection(
  fromView: RouteViewKind,
  toView: RouteViewKind
): 1 | -1 {
  const fromRank = ROUTE_DEPTH_ORDER[fromView] ?? 0;
  const toRank = ROUTE_DEPTH_ORDER[toView] ?? 0;
  return toRank >= fromRank ? 1 : -1;
}

/**
 * Directional, subtly dimensional route transition variants.
 * Uses GPU-only transform + opacity for interruptible, zero-blank-flash navigation.
 */
export const directionalPageVariants = {
  initial: (direction: 1 | -1) => ({
    opacity: 0,
    x: direction * 22,
    scale: direction > 0 ? 0.992 : 1.008,
  }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.34,
      ease: EASE_EDITORIAL,
    },
  },
  exit: (direction: 1 | -1) => ({
    opacity: 0,
    x: direction * -16,
    scale: direction > 0 ? 1.006 : 0.992,
    transition: {
      duration: 0.16,
      ease: EASE_SMOOTH,
    },
  }),
};

export interface Route3DTransitionConfig {
  fromX: number;
  fromY: number;
  fromRotateY: number;
  fromScale: number;
  fromOpacity: number;
  transformOrigin: string;
  duration: number;
  perspectivePx: number;
}

/**
 * Compute subtle, architectural 3D spatial page-transition keyframes.
 * Keeps rotation strictly bounded (±3.2deg) so forward and back navigation
 * feel physically connected inside one continuous archive without dizziness.
 */
export function compute3DRouteTransition(
  direction: 1 | -1,
  reducedMotion = false
): Route3DTransitionConfig {
  if (reducedMotion) {
    return {
      fromX: 0,
      fromY: 0,
      fromRotateY: 0,
      fromScale: 1,
      fromOpacity: 1,
      transformOrigin: '50% 50%',
      duration: 0,
      perspectivePx: 1600,
    };
  }

  return {
    fromX: direction * 44,
    fromY: 8,
    fromRotateY: direction * -3.2,
    fromScale: 0.986,
    fromOpacity: 0,
    transformOrigin: direction > 0 ? '84% 28%' : '16% 28%',
    duration: 0.42,
    perspectivePx: 1600,
  };
}

/**
 * Single exponential smoothing step used by self-stopping rAF pointer tracking loops.
 */
export function lerpStep(current: number, target: number, factor: number): number {
  const safeFactor = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0.12));
  return current + (target - current) * safeFactor;
}

/**
 * Frame-rate-independent exponential smoothing factor: `1 - exp(-lambda * dt)`.
 * Clamps `dtSeconds` to [0, 0.05] so tab switches or frame drops never cause sudden jumps.
 */
export function dtLerpFactor(lambda: number, dtSeconds: number): number {
  if (!Number.isFinite(lambda) || lambda <= 0 || !Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return 0;
  }
  const clampedDt = Math.min(0.05, dtSeconds);
  return 1 - Math.exp(-lambda * clampedDt);
}

/**
 * Returns true once smoothed pointer coordinates have converged close enough
 * to their target that the rAF loop can stop cleanly with zero idle CPU usage.
 */
export function isPointerSettled(
  currentX: number,
  targetX: number,
  currentY: number,
  targetY: number,
  epsilon = 0.0008
): boolean {
  return (
    Math.abs(targetX - currentX) <= epsilon &&
    Math.abs(targetY - currentY) <= epsilon
  );
}

export interface DepthLayerOffsets {
  rotateX: number;
  rotateY: number;
  mediaX: number;
  mediaY: number;
  overlayX: number;
  overlayY: number;
  sheenXPercent: number;
  sheenYPercent: number;
  glareAngleDeg: number;
}

/**
 * Compute physically coherent multi-layer 3D card response from normalized pointer
 * coordinates nx, ny in [-0.5, 0.5]:
 * - Card tilts subtly toward the viewer in perspective
 * - Inner photograph drifts opposite the pointer (background depth plane)
 * - Floating overlays drift slightly with the pointer (foreground depth plane)
 * - Soft specular reflection follows the cursor naturally
 */
export function computeDepthCardOffsets(
  nx: number,
  ny: number,
  intensity = 0.85
): DepthLayerOffsets {
  const base = computeCardTilt(nx, ny, intensity);
  const cx = Math.max(-0.5, Math.min(0.5, Number.isFinite(nx) ? nx : 0));
  const cy = Math.max(-0.5, Math.min(0.5, Number.isFinite(ny) ? ny : 0));
  const scale = Math.max(0.25, Math.min(1.2, Number.isFinite(intensity) ? intensity : 0.85));

  return {
    rotateX: base.rotateX,
    rotateY: base.rotateY,
    mediaX: base.mediaX,
    mediaY: base.mediaY,
    overlayX: Number((cx * 7 * scale).toFixed(2)),
    overlayY: Number((cy * 5 * scale).toFixed(2)),
    sheenXPercent: base.sheenXPercent,
    sheenYPercent: base.sheenYPercent,
    glareAngleDeg: Number((122 + cx * 34 - cy * 18).toFixed(2)),
  };
}

export interface SpringAxis {
  value: number;
  velocity: number;
}

export interface SpringConfig {
  /** Spring stiffness (higher = more responsive tracking, lower = slower gentle settling) */
  stiffness: number;
  /** Damping coefficient (near-critical 2*sqrt(stiffness) prevents rubbery bounce) */
  damping: number;
  /** Convergence threshold for resting snap */
  precision?: number;
}

/**
 * Refined spring presets inspired by MotionSites pointer physics:
 * - Natural, smooth ease-out acceleration when entering and tracking an image
 * - Slightly slower, unhurried settling motion when leaving an image
 * - Critically/slightly overdamped (zeta ~ 1.03–1.08) so archival plates feel weighted, never bouncy
 */
export const HOVER_SPRING_PRESETS = {
  cardTiltEnter: { stiffness: 115, damping: 22.2, precision: 0.0008 } satisfies SpringConfig,
  cardTiltLeave: { stiffness: 52, damping: 15.6, precision: 0.0008 } satisfies SpringConfig,
  cardPresenceEnter: { stiffness: 96, damping: 20.4, precision: 0.0012 } satisfies SpringConfig,
  cardPresenceLeave: { stiffness: 46, damping: 14.8, precision: 0.0012 } satisfies SpringConfig,
  lightPosEnter: { stiffness: 108, damping: 21.4, precision: 0.0008 } satisfies SpringConfig,
  lightPosLeave: { stiffness: 42, damping: 14.0, precision: 0.0008 } satisfies SpringConfig,
  lightOpacityEnter: { stiffness: 86, damping: 19.2, precision: 0.0015 } satisfies SpringConfig,
  lightOpacityLeave: { stiffness: 50, damping: 15.2, precision: 0.0015 } satisfies SpringConfig,
  heroTiltEnter: { stiffness: 92, damping: 20.0, precision: 0.0008 } satisfies SpringConfig,
  heroTiltLeave: { stiffness: 44, damping: 14.4, precision: 0.0008 } satisfies SpringConfig,
} as const;

const MAX_SPRING_SUBSTEP = 0.008;

/**
 * Advance a 1D damped harmonic spring toward `target` over `dtSeconds` using
 * sub-stepped semi-implicit Euler integration so motion is frame-rate-independent,
 * velocity-continuous, and unconditionally stable across 20Hz–240Hz displays.
 */
export function stepSpring(
  axis: SpringAxis,
  target: number,
  dtSeconds: number,
  config: SpringConfig
): SpringAxis {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return { value: axis.value, velocity: axis.velocity };
  }

  const clampedDt = Math.min(0.05, dtSeconds);
  const steps = Math.max(1, Math.ceil(clampedDt / MAX_SPRING_SUBSTEP));
  const h = clampedDt / steps;
  const { stiffness, damping } = config;

  let value = axis.value;
  let velocity = axis.velocity;

  for (let i = 0; i < steps; i++) {
    const force = (target - value) * stiffness;
    const accel = force - velocity * damping;
    velocity += accel * h;
    value += velocity * h;
  }

  return { value, velocity };
}

/**
 * Returns true when both position error and velocity have converged below precision,
 * allowing rAF loops to stop cleanly with zero idle CPU usage.
 */
export function isSpringAtRest(
  axis: SpringAxis,
  target: number,
  precision = 0.001
): boolean {
  return (
    Math.abs(target - axis.value) <= precision &&
    Math.abs(axis.velocity) <= precision * 12
  );
}

/**
 * Compute decoupled multi-layer card offsets where tilt/depth uses the card's
 * continuous tilt spring `(tiltNx, tiltNy)` while specular light tracking uses
 * its own independent, zero-jump light spring `(lightNx, lightNy)`.
 */
export function computeSplitDepthCardOffsets(
  tiltNx: number,
  tiltNy: number,
  lightNx: number,
  lightNy: number,
  intensity = 0.85
): DepthLayerOffsets {
  const tilt = computeDepthCardOffsets(tiltNx, tiltNy, intensity);
  const lx = Math.max(-0.5, Math.min(0.5, Number.isFinite(lightNx) ? lightNx : 0));
  const ly = Math.max(-0.5, Math.min(0.5, Number.isFinite(lightNy) ? lightNy : 0));

  return {
    rotateX: tilt.rotateX,
    rotateY: tilt.rotateY,
    mediaX: tilt.mediaX,
    mediaY: tilt.mediaY,
    overlayX: tilt.overlayX,
    overlayY: tilt.overlayY,
    sheenXPercent: Number(((lx + 0.5) * 100).toFixed(2)),
    sheenYPercent: Number(((ly + 0.5) * 100).toFixed(2)),
    glareAngleDeg: Number((122 + lx * 34 - ly * 18).toFixed(2)),
  };
}
