export interface TrailOrbitPose {
  /** Horizontal offset from viewport center in px */
  x: number;
  /** Vertical offset from viewport center in px */
  y: number;
  /** Visual scale (depth cue along orbit) */
  scale: number;
  /** Smooth fade-in/out opacity */
  opacity: number;
  /** Stacking order so front-arc items layer above far-arc items */
  zIndex: number;
  /** Subtle organic tilt in degrees */
  rotateDeg: number;
  /** Whether item is prominent enough for pointer/keyboard interaction */
  interactive: boolean;
}

export interface TrailPhaseState {
  introOpacity: number;
  introY: number;
  headingOpacity: number;
  headingY: number;
  /** 0..1 progress used for staggered word reveals */
  headingReveal: number;
  /** 0..1 overall orbit ring visibility */
  orbitPresence: number;
}

export interface CurtainSlidePose {
  /** Vertical translation percentage: 100 (below viewport) -> 0 (locked in viewport) */
  yPercent: number;
  /** Subtle receding scale when the next curtain rises over this slide */
  recedeScale: number;
  /** Darkening scrim opacity as the next curtain covers this slide */
  dimOpacity: number;
  /** Gentle cinematic zoom on the photograph as it enters and settles */
  mediaScale: number;
  /** Caption opacity (0 -> 1 -> fades as next slide covers it) */
  captionOpacity: number;
  /** Caption subtle upward drift in px */
  captionY: number;
  /** Whether this slide is currently the primary interactive slide */
  isActive: boolean;
}

export interface HighlightReelBeatPose {
  /** Focal posted-event photograph vertical offset in % of collage stage height */
  focalYPercent: number;
  /** Focal photograph gentle settle scale */
  focalScale: number;
  /** Focal photograph subtle organic tilt in degrees (settles to 0 at dwell) */
  focalRotateDeg: number;
  /** Focal photograph opacity */
  focalOpacity: number;
  /** Subtle internal Ken Burns scale inside the framed photograph */
  mediaScale: number;
  /** Related archival artifact plate vertical offset in px (faster parallax layer) */
  artifactY: number;
  /** Related archival artifact plate horizontal drift in px */
  artifactX: number;
  /** Related archival artifact plate subtle rotation in degrees */
  artifactRotateDeg: number;
  /** Related archival artifact plate opacity */
  artifactOpacity: number;
  /** Secondary posted event detail photo vertical offset in px (slower parallax layer) */
  companionY: number;
  /** Secondary posted event detail photo opacity */
  companionOpacity: number;
  /** Geometric tonal swatch vertical drift in px (fastest parallax accent) */
  swatchY: number;
  /** Geometric tonal swatch opacity */
  swatchOpacity: number;
  /** Left-column editorial copy opacity (strictly non-overlapping between beats) */
  copyOpacity: number;
  /** Left-column editorial copy subtle vertical lift in px */
  copyY: number;
  /** True for exactly one active beat at any scroll progress */
  isActive: boolean;
}

export interface ChapterProgressState {
  activeIndex: number;
  /** 0..1 progress within the active chapter */
  sectionProgress: number;
  /** Overall page progress 0..1 */
  overallProgress: number;
}

export const clamp01 = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
};

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Computes the two-beat editorial typography choreography inside the pinned
 * Walton-inspired Circular Orbit Archive Trail:
 * - Beat 1 (0.00 -> 0.36): Centered lead-in statement rises & holds, then dissolves cleanly.
 * - Beat 2 (0.34 -> 1.00): Chapter marker & display headline reveal word-by-word in the center
 *   while the full photograph constellation orbits around it.
 */
export function computeCircularTrailPhase(progress: number): TrailPhaseState {
  const p = clamp01(progress);

  const introIn = smoothstep(0.0, 0.14, p);
  const introOut = 1 - smoothstep(0.27, 0.39, p);
  const introOpacity = introIn * introOut;
  const introY = (1 - introIn) * 26 - smoothstep(0.27, 0.39, p) * 22;

  const headingIn = smoothstep(0.35, 0.54, p);
  const headingOut = 1 - smoothstep(0.92, 1.0, p);
  const headingOpacity = headingIn * (0.25 + 0.75 * headingOut);
  const headingY = (1 - headingIn) * 24;
  const headingReveal = smoothstep(0.35, 0.62, p);

  const orbitPresence = smoothstep(0.02, 0.16, p);

  return {
    introOpacity,
    introY,
    headingOpacity,
    headingY,
    headingReveal,
    orbitPresence,
  };
}

/**
 * Computes the orbital position, scale, depth, and opacity of each archival photograph
 * or architectural accent chip along the elliptical Walton circular trail.
 *
 * Guarantees a safe inner clearance radius around the centered editorial headline so
 * larger orbiting photos frame the typography generously without obscuring it.
 */
export function computeCircularTrailItemPose(
  index: number,
  total: number,
  progress: number,
  viewportWidth: number,
  viewportHeight: number,
  options?: {
    radiusMultiplier?: number;
    angleOffsetRad?: number;
    isAccentChip?: boolean;
  }
): TrailOrbitPose {
  const safeTotal = Math.max(1, total);
  const p = clamp01(progress);
  const vw = Math.max(320, viewportWidth);
  const vh = Math.max(480, viewportHeight);

  const radiusMult = options?.radiusMultiplier ?? 1;
  const extraAngle = options?.angleOffsetRad ?? 0;
  const isAccentChip = Boolean(options?.isAccentChip);

  // Base angle evenly spaced around the full 2*PI ring, sweeping ~225deg smoothly across scroll
  const baseAngle = (index / safeTotal) * Math.PI * 2 - Math.PI / 2 + extraAngle;
  const sweepAngle = p * Math.PI * 1.28;
  const angle = baseAngle + sweepAngle;

  // Staggered arrival so items blossom sequentially into the orbital ring as scroll begins
  const staggerStart = (index / safeTotal) * 0.22;
  const arrival = smoothstep(staggerStart, staggerStart + 0.24, p);

  // Expanded safe elliptical radii so larger orbiting photographs keep generous center clearance
  const minSafeRx = Math.min(vw * 0.415, Math.max(292, vw * 0.318));
  const minSafeRy = Math.min(vh * 0.395, Math.max(218, vh * 0.318));

  // Orbit expands gracefully from a wider sweeping arc into a balanced gallery ring,
  // then opens outward gently near the end of the pinned section.
  const exitExpand = 1 + smoothstep(0.84, 1.0, p) * 0.22;
  const entryRadialFactor = 1.24 - 0.24 * arrival;

  // Subtle alternating radial rhythm so the constellation feels organic, not mechanical
  const radialWave = 1 + (index % 2 === 0 ? 0.06 : -0.05) + Math.sin(angle * 2 + index) * 0.028;

  const rx = minSafeRx * radiusMult * entryRadialFactor * exitExpand * radialWave;
  const ry = minSafeRy * radiusMult * entryRadialFactor * exitExpand * radialWave;

  const x = Math.cos(angle) * rx;
  const y = Math.sin(angle) * ry;

  // Depth cue: items sweeping across the bottom-right / front arc scale slightly larger
  const depthWave = (Math.sin(angle) + 1) * 0.5; // 0 at top, 1 at bottom
  const baseScale = isAccentChip
    ? 0.85 + depthWave * 0.28
    : 0.84 + depthWave * 0.24;
  const scale = baseScale * (0.74 + 0.26 * arrival);

  const exitFade = 1 - smoothstep(0.91, 1.0, p) * 0.65;
  const opacity = arrival * exitFade * (isAccentChip ? 0.88 : 0.76 + depthWave * 0.24);

  const zIndex = Math.round(12 + depthWave * 24) + (isAccentChip ? -4 : 0);
  const rotateDeg = Math.cos(angle) * (isAccentChip ? 2.2 : 2.6);

  return {
    x,
    y,
    scale,
    opacity,
    zIndex,
    rotateDeg,
    interactive: !isAccentChip && opacity > 0.45,
  };
}

/**
 * Computes the layered full-bleed curtain slide pose (preserved for backward compatibility).
 */
export function computeCurtainSlidePose(
  index: number,
  total: number,
  progress: number
): CurtainSlidePose {
  const safeTotal = Math.max(1, total);
  const p = clamp01(progress);

  if (safeTotal === 1) {
    return {
      yPercent: 0,
      recedeScale: 1,
      dimOpacity: 0,
      mediaScale: 1.04 - p * 0.04,
      captionOpacity: 1,
      captionY: 0,
      isActive: true,
    };
  }

  const transitions = safeTotal - 1;
  const holdRatio = 0.24;
  const trailingHold = 0.2;
  const totalUnits = transitions + trailingHold;
  const scaled = p * totalUnits;

  const glideForSegment = (segmentIndex: number): number => {
    const rawSegment = clamp01(scaled - segmentIndex);
    return clamp01((rawSegment - holdRatio) / (1 - holdRatio));
  };

  const enterRaw = index === 0 ? 1 : glideForSegment(index - 1);
  const enterEase = smoothstep(0, 1, enterRaw);
  const coverRaw = index === safeTotal - 1 ? 0 : glideForSegment(index);
  const coverEase = smoothstep(0, 1, coverRaw);

  const yPercent = index === 0 ? 0 : (1 - enterEase) * 100;
  const recedeScale = 1 - coverEase * 0.055;
  const dimOpacity = coverEase * 0.48;
  const mediaScale = 1.075 - enterEase * 0.075;

  const captionIn = index === 0 ? 1 : smoothstep(0.8, 0.98, enterRaw);
  const captionOut = 1 - smoothstep(0.0, 0.22, coverRaw);
  const captionOpacity = captionIn * captionOut;
  const captionY = (1 - captionIn) * 16 - smoothstep(0.0, 0.22, coverRaw) * 14;

  let activeIdx = 0;
  for (let i = 1; i < safeTotal; i++) {
    if (glideForSegment(i - 1) >= 0.5) {
      activeIdx = i;
    }
  }

  return {
    yPercent,
    recedeScale,
    dimOpacity,
    mediaScale,
    captionOpacity,
    captionY,
    isActive: activeIdx === index,
  };
}

/**
 * Computes multi-depth Walton-inspired editorial collage choreography for the
 * Archive Highlight Reel (non-full-screen framed event photographs combined with
 * faster-moving archival artifact plates, slower secondary detail photos, and
 * architectural tonal swatches on the Modern Ivory canvas).
 *
 * Guarantees:
 * - Each beat holds cleanly in a settled composition plateau so text and imagery are effortless to read.
 * - Focal image, archival artifact, companion detail, and swatches glide at distinct parallax speeds.
 * - Outgoing left-column copy clears completely before incoming copy enters (zero overlapping text).
 */
export function computeHighlightReelBeatPose(
  index: number,
  total: number,
  progress: number
): HighlightReelBeatPose {
  const safeTotal = Math.max(1, total);
  const p = clamp01(progress);

  if (safeTotal === 1) {
    return {
      focalYPercent: 0,
      focalScale: 1,
      focalRotateDeg: 0,
      focalOpacity: 1,
      mediaScale: 1.04 - p * 0.04,
      artifactY: (0.5 - p) * 28,
      artifactX: 0,
      artifactRotateDeg: 1.5,
      artifactOpacity: 1,
      companionY: (0.5 - p) * 14,
      companionOpacity: 1,
      swatchY: (0.5 - p) * 44,
      swatchOpacity: 0.92,
      copyOpacity: 1,
      copyY: 0,
      isActive: true,
    };
  }

  const transitions = safeTotal - 1;
  const holdRatio = 0.34;
  const trailingHold = 0.28;
  const totalUnits = transitions + trailingHold;
  const scaled = p * totalUnits;

  const glideForSegment = (segmentIndex: number): number => {
    const rawSegment = clamp01(scaled - segmentIndex);
    return clamp01((rawSegment - holdRatio) / (1 - holdRatio));
  };

  // Beat dwell progress within its own settled plateau for subtle continuous parallax breathing
  const rawOwnSegment = clamp01(scaled - index);
  const dwellDrift = clamp01(rawOwnSegment / Math.max(0.01, holdRatio)) - 0.5; // -0.5 -> +0.5

  const enterRaw = index === 0 ? 1 : glideForSegment(index - 1);
  const enterEase = smoothstep(0, 1, enterRaw);

  const exitRaw = index === safeTotal - 1 ? 0 : glideForSegment(index);
  const exitEase = smoothstep(0, 1, exitRaw);

  const tiltSign = index % 2 === 0 ? 1 : -1;

  // Focal posted event photograph: glides cleanly from below (+44%) -> rests at 0% -> drifts upward (-34%)
  const focalYPercent = (1 - enterEase) * 44 - exitEase * 34 - dwellDrift * 2.2;
  const focalScale = 0.91 + enterEase * 0.09 - exitEase * 0.07;
  const focalRotateDeg = (1 - enterEase) * (tiltSign * 2.2) - exitEase * (tiltSign * 1.8);
  const focalOpacity =
    (index === 0 ? 1 : smoothstep(0.14, 0.62, enterRaw)) *
    (1 - smoothstep(0.38, 0.86, exitRaw));
  const mediaScale = 1.07 - enterEase * 0.055 - dwellDrift * 0.025;

  // Related archival artifact plate: 1.48x faster parallax speed & subtle opposing counter-drift
  const artifactY = (1 - enterEase) * 148 - exitEase * 136 - dwellDrift * 26;
  const artifactX = (1 - enterEase) * (tiltSign * 24) - exitEase * (tiltSign * 16);
  const artifactRotateDeg = tiltSign * (2.2 + (1 - enterEase) * 3.6 - exitEase * 2.4);
  const artifactOpacity =
    (index === 0 ? 1 : smoothstep(0.18, 0.66, enterRaw)) *
    (1 - smoothstep(0.34, 0.82, exitRaw));

  // Secondary companion event photograph: 0.72x slower parallax depth plane
  const companionY = (1 - enterEase) * 86 - exitEase * 74 - dwellDrift * 13;
  const companionOpacity =
    (index === 0 ? 1 : smoothstep(0.22, 0.7, enterRaw)) *
    (1 - smoothstep(0.3, 0.78, exitRaw));

  // Geometric tonal swatches: 1.75x fastest ambient depth parallax
  const swatchY = (1 - enterEase) * 185 - exitEase * 175 - dwellDrift * 34;
  const swatchOpacity =
    (index === 0 ? 1 : smoothstep(0.14, 0.6, enterRaw)) *
    (1 - smoothstep(0.34, 0.82, exitRaw)) *
    0.92;

  // Non-overlapping left-column editorial copy: outgoing clears by 0.36, incoming enters 0.44 -> 0.76
  const copyIn = index === 0 ? 1 : smoothstep(0.44, 0.76, enterRaw);
  const copyOut = 1 - smoothstep(0.06, 0.36, exitRaw);
  const copyOpacity = copyIn * copyOut;
  const copyY = (1 - copyIn) * 18 - smoothstep(0.06, 0.36, exitRaw) * 14;

  let activeIdx = 0;
  for (let i = 1; i < safeTotal; i++) {
    if (glideForSegment(i - 1) >= 0.5) {
      activeIdx = i;
    }
  }

  return {
    focalYPercent,
    focalScale,
    focalRotateDeg,
    focalOpacity,
    mediaScale,
    artifactY,
    artifactX,
    artifactRotateDeg,
    artifactOpacity,
    companionY,
    companionOpacity,
    swatchY,
    swatchOpacity,
    copyOpacity,
    copyY,
    isActive: activeIdx === index,
  };
}

/**
 * Computes active chapter index & local section progress for the floating right-edge
 * chapter navigation rail based on measured section top offsets.
 */
export function computeActiveChapterIndex(
  scrollY: number,
  sectionTops: number[],
  totalScrollableHeight: number,
  viewportHeight: number
): ChapterProgressState {
  if (sectionTops.length === 0) {
    return { activeIndex: 0, sectionProgress: 0, overallProgress: 0 };
  }

  const anchorY = scrollY + viewportHeight * 0.35;
  let activeIndex = 0;

  for (let i = 0; i < sectionTops.length; i++) {
    if (anchorY >= sectionTops[i]) {
      activeIndex = i;
    } else {
      break;
    }
  }

  const currentTop = sectionTops[activeIndex] ?? 0;
  const nextTop =
    activeIndex < sectionTops.length - 1
      ? sectionTops[activeIndex + 1]
      : Math.max(currentTop + viewportHeight, totalScrollableHeight);
  const span = Math.max(1, nextTop - currentTop);
  const sectionProgress = clamp01((anchorY - currentTop) / span);

  const maxScroll = Math.max(1, totalScrollableHeight - viewportHeight);
  const overallProgress = clamp01(scrollY / maxScroll);

  return {
    activeIndex,
    sectionProgress,
    overallProgress,
  };
}
