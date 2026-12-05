export interface HeroScrollExitPose {
  /** Subtle 3D backward pitch in degrees as visitor scrolls past the 3D installation */
  frameRotateXDeg: number;
  /** Gentle scale recede of the outer hero frame */
  frameScale: number;
  /** Vertical drift of the hero frame in px */
  frameY: number;
  /** Opacity softening near full departure */
  frameOpacity: number;
  /** Headline upward parallax travel in px */
  headlineY: number;
  /** Depth separation boost applied to floating 3D prints */
  printsSpreadY: number;
  /** Internal photograph slow counter-scale */
  photoScale: number;
}

export interface WavePillarPose {
  /** Pillar highlight intensity 0..1 as the luminous wave sweeps past */
  intensity: number;
  /** Vertical float lift in px when active */
  liftY: number;
  /** Subtle scale emphasis */
  scale: number;
  /** True for the single pillar closest to the wave crest */
  isActive: boolean;
}

export interface WaveChronicleFrame {
  /** 0..1 continuous SVG stroke draw ratio for the luminous wave ribbon */
  waveDrawProgress: number;
  /** Normalized X (0..1000) and Y (0..320) coordinates of the leading light pulse on the SVG wave */
  pulseX: number;
  pulseY: number;
  /** Subtle lateral parallax drift of the background atmospheric glow (-1..1) */
  atmosphereShift: number;
  /** Editorial header reveal 0..1 */
  headerReveal: number;
  /** Pose for each vertical architectural glass pillar */
  pillars: WavePillarPose[];
  /** Index of the currently highlighted pillar */
  activePillarIndex: number;
}

export type StoryTransitionPattern =
  | 'rise-glass-slab'
  | 'perspective-tilt-emerge'
  | 'depth-plane-glide'
  | 'curtain-prism-lift'
  | 'zenith-scale-settle';

export interface StoryScenePose {
  index: number;
  pattern: StoryTransitionPattern;
  /** Main right-side glass exhibition panel vertical travel in % */
  panelYPercent: number;
  /** Main panel subtle horizontal depth offset in px */
  panelX: number;
  /** Main panel 3D perspective pitch (rotateX in deg) */
  panelRotateXDeg: number;
  /** Main panel subtle 3D yaw (rotateY in deg) */
  panelRotateYDeg: number;
  /** Main panel scale (approaching from depth -> 1 -> receding) */
  panelScale: number;
  /** Main panel opacity */
  panelOpacity: number;
  /** Internal photograph zoom inside the glass panel */
  photoScale: number;
  /** Internal photograph vertical counter-parallax in px */
  photoParallaxY: number;
  /** Floating secondary glass detail card vertical offset in px (faster layer) */
  detailCardY: number;
  /** Floating secondary glass detail card horizontal offset in px */
  detailCardX: number;
  /** Floating secondary glass detail card opacity */
  detailCardOpacity: number;
  /** Oversized scene number vertical roll offset in % (-110% exit -> 0% active -> +110% queued) */
  numberRollYPercent: number;
  /** Oversized scene number opacity */
  numberOpacity: number;
  /** Editorial title & supporting copy opacity (non-overlapping between scenes) */
  copyOpacity: number;
  /** Editorial title vertical reveal lift in px */
  copyY: number;
  /** True for exactly one active scene at any scroll progress */
  isActive: boolean;
}

export interface SceneAtmosphereSpec {
  id: string;
  label: string;
  /** Primary warm ivory / cream / baby-blue ambient radial gradient CSS */
  primaryGlow: string;
  /** Secondary chocolate-brown / baby-blue depth radial gradient CSS */
  secondaryGlow: string;
  /** Accent tint for subtle hairline & number highlight */
  accentHex: string;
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
 * Five distinct illuminated atmospheres for the Pinned Numbered Archive Scroll Story,
 * strictly crafted from Warm Modern Ivory, Deep Chocolate Brown, Soft Baby Blue, and Neutral Whites.
 */
export const STORY_SCENE_ATMOSPHERES: SceneAtmosphereSpec[] = [
  {
    id: 'ivory-sunlight',
    label: 'Warm Ivory & Soft Sunlit Cream',
    primaryGlow:
      'radial-gradient(ellipse 68% 58% at 72% 44%, rgba(255, 250, 240, 0.92), rgba(236, 223, 204, 0.48) 54%, transparent 78%)',
    secondaryGlow:
      'radial-gradient(ellipse 56% 52% at 16% 82%, rgba(92, 62, 46, 0.2), transparent 72%)',
    accentHex: '#47769B',
  },
  {
    id: 'mocha-mist',
    label: 'Espresso Depth & Baby-Blue Zenith',
    primaryGlow:
      'radial-gradient(ellipse 66% 58% at 76% 36%, rgba(176, 208, 236, 0.44), rgba(226, 238, 248, 0.24) 52%, transparent 76%)',
    secondaryGlow:
      'radial-gradient(ellipse 64% 58% at 22% 68%, rgba(62, 41, 30, 0.24), rgba(110, 79, 60, 0.1) 52%, transparent 76%)',
    accentHex: '#3D6C91',
  },
  {
    id: 'sky-courtyard',
    label: 'Diffused Baby-Blue Daylight & Alabaster',
    primaryGlow:
      'radial-gradient(ellipse 70% 60% at 64% 48%, rgba(186, 216, 240, 0.48), rgba(246, 242, 234, 0.34) 56%, transparent 80%)',
    secondaryGlow:
      'radial-gradient(ellipse 52% 48% at 14% 24%, rgba(255, 252, 246, 0.9), transparent 72%)',
    accentHex: '#47769B',
  },
  {
    id: 'warm-chocolate-horizon',
    label: 'Deep Chocolate Horizon & Illuminated Cream',
    primaryGlow:
      'radial-gradient(ellipse 66% 56% at 32% 44%, rgba(82, 54, 40, 0.26), rgba(136, 102, 82, 0.12) 52%, transparent 76%)',
    secondaryGlow:
      'radial-gradient(ellipse 62% 54% at 80% 72%, rgba(255, 248, 236, 0.84), rgba(190, 218, 240, 0.26) 54%, transparent 78%)',
    accentHex: '#5A3D2E',
  },
  {
    id: 'alabaster-rim',
    label: 'Luminous Alabaster & Cool Sky Refraction',
    primaryGlow:
      'radial-gradient(ellipse 68% 58% at 74% 50%, rgba(255, 252, 246, 0.92), rgba(194, 220, 242, 0.36) 54%, transparent 78%)',
    secondaryGlow:
      'radial-gradient(ellipse 58% 50% at 18% 76%, rgba(56, 37, 27, 0.22), transparent 74%)',
    accentHex: '#47769B',
  },
];

const STORY_PATTERNS: StoryTransitionPattern[] = [
  'rise-glass-slab',
  'perspective-tilt-emerge',
  'depth-plane-glide',
  'curtain-prism-lift',
  'zenith-scale-settle',
];

/**
 * Compute scroll-linked camera & depth exit choreography for the opening 3D Archive Hero
 * as the visitor scrolls smoothly from the opening installation into the Wave Chronicle.
 */
export function computeHeroScrollExitPose(
  progress: number,
  reducedMotion = false
): HeroScrollExitPose {
  const p = clamp01(progress);
  if (reducedMotion) {
    return {
      frameRotateXDeg: 0,
      frameScale: 1,
      frameY: 0,
      frameOpacity: 1,
      headlineY: 0,
      printsSpreadY: 0,
      photoScale: 1.03,
    };
  }

  const eased = smoothstep(0, 1, p);
  return {
    frameRotateXDeg: Number((eased * 5.2).toFixed(3)),
    frameScale: Number((1 - eased * 0.055).toFixed(4)),
    frameY: Number((-eased * 34).toFixed(2)),
    frameOpacity: Number((1 - smoothstep(0.68, 1, p) * 0.34).toFixed(3)),
    headlineY: Number((-eased * 44).toFixed(2)),
    printsSpreadY: Number((-eased * 28).toFixed(2)),
    photoScale: Number((1.035 + eased * 0.065).toFixed(4)),
  };
}

/**
 * Evaluate the continuous architectural sine-wave curve (viewBox 0..1000 x 0..320)
 * inspired by the sweeping illuminated timeline in the reference video (00:05-00:06).
 */
export function evaluateChronicleWavePoint(t: number): { x: number; y: number } {
  const clamped = clamp01(t);
  const x = 40 + clamped * 920;
  // Two smooth full-span harmonic undulations creating 5 natural crest/trough rhythm stations
  const y = 160 - Math.sin(clamped * Math.PI * 2.5 - Math.PI * 0.25) * 96;
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  };
}

/**
 * Compute scroll-scrubbed state for the Pinned Luminous Archive Wave Chronicle scene:
 * drives the glowing SVG curve draw, traveling light pulse, and 5 architectural glass era pillars.
 */
export function computeWaveChronicleFrame(
  progress: number,
  pillarCount = 5
): WaveChronicleFrame {
  const p = clamp01(progress);
  const safeCount = Math.max(1, pillarCount);

  const waveDrawProgress = clamp01(0.06 + p * 0.94);
  const pulse = evaluateChronicleWavePoint(waveDrawProgress);
  const headerReveal = smoothstep(0.0, 0.22, p);
  const atmosphereShift = Number(((p - 0.5) * 2).toFixed(3));

  let activePillarIndex = 0;
  let maxIntensity = -1;

  const pillars: WavePillarPose[] = Array.from({ length: safeCount }, (_, idx) => {
    const center = safeCount === 1 ? 0.5 : idx / (safeCount - 1);
    const dist = Math.abs(p - center);
    const spread = safeCount > 1 ? 0.72 / (safeCount - 1) : 1;
    const intensity = clamp01(1 - dist / Math.max(0.18, spread));
    const smoothIntensity = smoothstep(0, 1, intensity);

    if (smoothIntensity > maxIntensity) {
      maxIntensity = smoothIntensity;
      activePillarIndex = idx;
    }

    return {
      intensity: Number(smoothIntensity.toFixed(3)),
      liftY: Number((-smoothIntensity * 18).toFixed(2)),
      scale: Number((0.97 + smoothIntensity * 0.045).toFixed(4)),
      isActive: false,
    };
  });

  if (pillars[activePillarIndex]) {
    pillars[activePillarIndex].isActive = true;
  }

  return {
    waveDrawProgress: Number(waveDrawProgress.toFixed(4)),
    pulseX: pulse.x,
    pulseY: pulse.y,
    atmosphereShift,
    headerReveal: Number(headerReveal.toFixed(3)),
    pillars,
    activePillarIndex,
  };
}

/**
 * Compute scroll-scrubbed 3D choreography for each chapter in the Pinned Numbered
 * Archive Scroll Story (01 -> 05).
 *
 * Guarantees:
 * - Distinct transition geometry per chapter so the sequence never feels repetitive.
 * - Clean dwell plateau per event where imagery is crisp, flat, and clickable.
 * - Masked vertical number roll (-110% -> 0% -> +110%) matching the video's iconic chapter counter.
 * - Strictly non-overlapping editorial text between consecutive scenes.
 */
export function computeStoryScenePose(
  index: number,
  total: number,
  progress: number
): StoryScenePose {
  const safeTotal = Math.max(1, total);
  const p = clamp01(progress);
  const pattern = STORY_PATTERNS[index % STORY_PATTERNS.length];

  if (safeTotal === 1) {
    return {
      index,
      pattern,
      panelYPercent: 0,
      panelX: 0,
      panelRotateXDeg: 0,
      panelRotateYDeg: 0,
      panelScale: 1,
      panelOpacity: 1,
      photoScale: Number((1.05 - p * 0.05).toFixed(4)),
      photoParallaxY: Number(((0.5 - p) * 18).toFixed(1)),
      detailCardY: Number(((0.5 - p) * 24).toFixed(1)),
      detailCardX: 0,
      detailCardOpacity: 1,
      numberRollYPercent: 0,
      numberOpacity: 1,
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

  const rawOwnSegment = clamp01(scaled - index);
  const dwellDrift = clamp01(rawOwnSegment / Math.max(0.01, holdRatio)) - 0.5;

  const enterRaw = index === 0 ? 1 : glideForSegment(index - 1);
  const enterEase = smoothstep(0, 1, enterRaw);

  const exitRaw = index === safeTotal - 1 ? 0 : glideForSegment(index);
  const exitEase = smoothstep(0, 1, exitRaw);

  // Varied 3D motion geometry per chapter pattern
  let panelYPercent = (1 - enterEase) * 58 - exitEase * 46 - dwellDrift * 2.4;
  let panelX = 0;
  let panelRotateXDeg = (1 - enterEase) * 8.5 - exitEase * 6.5;
  let panelRotateYDeg = 0;
  let panelScale = 0.9 + enterEase * 0.1 - exitEase * 0.085;

  if (pattern === 'perspective-tilt-emerge') {
    panelYPercent = (1 - enterEase) * 48 - exitEase * 42 - dwellDrift * 2.2;
    panelX = (1 - enterEase) * 44 - exitEase * 28;
    panelRotateXDeg = (1 - enterEase) * 5.5 - exitEase * 5;
    panelRotateYDeg = (1 - enterEase) * -9 + exitEase * 6.5;
  } else if (pattern === 'depth-plane-glide') {
    panelYPercent = (1 - enterEase) * 36 - exitEase * 48 - dwellDrift * 2.6;
    panelX = (1 - enterEase) * -32 + exitEase * 24;
    panelRotateXDeg = (1 - enterEase) * 6 - exitEase * 7;
    panelRotateYDeg = (1 - enterEase) * 7.5 - exitEase * 5.5;
    panelScale = 0.85 + enterEase * 0.15 - exitEase * 0.09;
  } else if (pattern === 'curtain-prism-lift') {
    panelYPercent = (1 - enterEase) * 64 - exitEase * 38 - dwellDrift * 2;
    panelRotateXDeg = (1 - enterEase) * 10 - exitEase * 4.5;
    panelRotateYDeg = (1 - enterEase) * -4.5 + exitEase * 4.5;
  } else if (pattern === 'zenith-scale-settle') {
    panelYPercent = (1 - enterEase) * 42 - exitEase * 36 - dwellDrift * 2;
    panelScale = 1.07 - enterEase * 0.07 - exitEase * 0.08;
    panelRotateXDeg = (1 - enterEase) * -5 - exitEase * 5;
  }

  const panelOpacity =
    (index === 0 ? 1 : smoothstep(0.08, 0.56, enterRaw)) *
    (1 - smoothstep(0.42, 0.88, exitRaw));

  const photoScale = 1.08 - enterEase * 0.065 - dwellDrift * 0.025;
  const photoParallaxY = (1 - enterEase) * 26 - exitEase * 22 - dwellDrift * 10;

  // Faster floating glass detail card layered in front
  const dirSign = index % 2 === 0 ? 1 : -1;
  const detailCardY = (1 - enterEase) * 118 - exitEase * 108 - dwellDrift * 22;
  const detailCardX = (1 - enterEase) * (dirSign * 22) - exitEase * (dirSign * 14);
  const detailCardOpacity =
    (index === 0 ? 1 : smoothstep(0.22, 0.68, enterRaw)) *
    (1 - smoothstep(0.28, 0.76, exitRaw));

  // Masked vertical rolling chapter number (01 -> 02 -> 03 -> 04 -> 05)
  const numberIn = index === 0 ? 1 : smoothstep(0.26, 0.72, enterRaw);
  const numberOut = smoothstep(0.24, 0.7, exitRaw);
  const numberRollYPercent = (1 - numberIn) * 112 - numberOut * 112;
  const numberOpacity =
    (index === 0 ? 1 : smoothstep(0.2, 0.58, enterRaw)) *
    (1 - smoothstep(0.38, 0.76, exitRaw));

  // Non-overlapping editorial copy: outgoing clears by 0.36, incoming enters 0.44 -> 0.78
  const copyIn = index === 0 ? 1 : smoothstep(0.44, 0.78, enterRaw);
  const copyOut = 1 - smoothstep(0.08, 0.36, exitRaw);
  const copyOpacity = copyIn * copyOut;
  const copyY = (1 - copyIn) * 24 - smoothstep(0.08, 0.36, exitRaw) * 18;

  let activeIdx = 0;
  for (let i = 1; i < safeTotal; i++) {
    if (glideForSegment(i - 1) >= 0.5) {
      activeIdx = i;
    }
  }

  return {
    index,
    pattern,
    panelYPercent: Number(panelYPercent.toFixed(2)),
    panelX: Number(panelX.toFixed(1)),
    panelRotateXDeg: Number(panelRotateXDeg.toFixed(2)),
    panelRotateYDeg: Number(panelRotateYDeg.toFixed(2)),
    panelScale: Number(panelScale.toFixed(4)),
    panelOpacity: Number(panelOpacity.toFixed(3)),
    photoScale: Number(photoScale.toFixed(4)),
    photoParallaxY: Number(photoParallaxY.toFixed(1)),
    detailCardY: Number(detailCardY.toFixed(1)),
    detailCardX: Number(detailCardX.toFixed(1)),
    detailCardOpacity: Number(detailCardOpacity.toFixed(3)),
    numberRollYPercent: Number(numberRollYPercent.toFixed(1)),
    numberOpacity: Number(numberOpacity.toFixed(3)),
    copyOpacity: Number(copyOpacity.toFixed(3)),
    copyY: Number(copyY.toFixed(1)),
    isActive: activeIdx === index,
  };
}
