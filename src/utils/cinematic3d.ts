import type { ArchiveEvent } from '../types/archive';

export type RgbTuple = readonly [number, number, number];

export interface AmbientPalette {
  primary: RgbTuple;
  secondary: RgbTuple;
}

/**
 * Curated ambient particle palettes aligned with ADWORDS moments'
 * Sunlit Travertine, Sky-Mist & Frosted Glass identity.
 */
const CATEGORY_AMBIENT_PALETTES: Record<string, AmbientPalette> = {
  symposium: {
    primary: [140, 178, 212], // Horizon sky-mist #8CB2D4
    secondary: [216, 200, 178], // Sunlit travertine
  },
  exhibition: {
    primary: [176, 206, 232], // Pale twilight sky #B0CEE8
    secondary: [188, 174, 158], // Warm limestone
  },
  performance: {
    primary: [148, 184, 216], // Dusk horizon blue
    secondary: [236, 216, 188], // Sunlit water glint
  },
  workshop: {
    primary: [194, 178, 158], // Travertine stone
    secondary: [140, 178, 212], // Sky mist
  },
  recognition: {
    primary: [226, 206, 176], // Warm sunlit sand
    secondary: [162, 196, 226], // Pale sky highlight
  },
  'field study': {
    primary: [126, 166, 202], // Horizon slate blue
    secondary: [200, 188, 174], // Weathered mineral stone
  },
  milestone: {
    primary: [176, 162, 146], // Architectural limestone
    secondary: [182, 210, 234], // Moonlit sky blue
  },
};

const DEFAULT_AMBIENT_PALETTE: AmbientPalette = {
  primary: [140, 178, 212],
  secondary: [210, 194, 174],
};

export function getEventAmbientPalette(category?: string): AmbientPalette {
  if (!category) return DEFAULT_AMBIENT_PALETTE;
  const key = category.trim().toLowerCase();
  return CATEGORY_AMBIENT_PALETTES[key] ?? DEFAULT_AMBIENT_PALETTE;
}

export function lerpRgb(from: RgbTuple, to: RgbTuple, t: number): RgbTuple {
  const c = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return [
    Math.round(from[0] + (to[0] - from[0]) * c),
    Math.round(from[1] + (to[1] - from[1]) * c),
    Math.round(from[2] + (to[2] - from[2]) * c),
  ];
}

/**
 * Compute subtle particle streak length multiplier from instantaneous scroll velocity
 * and depth layer factor (0.35 far, 0.7 mid, 1.0 near).
 * At rest -> 1.0 (soft circular mote). Under brisk scroll -> up to ~4.6x delicate streak.
 */
export function computeParticleStreak(
  scrollVelocityPxPerSec: number,
  depthFactor: number
): number {
  const speed = Number.isFinite(scrollVelocityPxPerSec)
    ? Math.abs(scrollVelocityPxPerSec)
    : 0;
  const depth = Math.max(0.25, Math.min(1.2, Number.isFinite(depthFactor) ? depthFactor : 0.7));
  if (speed < 45) return 1;
  const normalized = Math.min(1, (speed - 45) / 2200);
  return Number((1 + normalized * 3.6 * depth).toFixed(3));
}

/**
 * Select real published archive events for the Scroll-Driven 3D Memory Journey:
 * includes published historical milestones plus featured published events, deduplicated
 * and sorted chronologically oldest-to-newest so scrolling feels like moving forward
 * through real ADWORDS moments history.
 */
export function buildMemoryJourneyEvents(
  events: ArchiveEvent[],
  maxItems = 6
): ArchiveEvent[] {
  const published = events.filter((e) => e.status === 'published');
  if (published.length === 0) return [];

  const seen = new Set<string>();
  const prioritized: ArchiveEvent[] = [];

  for (const evt of published) {
    if ((evt.historical || evt.featured) && !seen.has(evt.id)) {
      seen.add(evt.id);
      prioritized.push(evt);
    }
  }

  // Fill up to min(maxItems, published.length) with newest remaining published events if needed
  if (prioritized.length < Math.min(5, maxItems, published.length)) {
    for (const evt of published) {
      if (!seen.has(evt.id)) {
        seen.add(evt.id);
        prioritized.push(evt);
        if (prioritized.length >= Math.min(5, maxItems)) break;
      }
    }
  }

  return prioritized
    .slice(0, Math.max(1, maxItems))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface ScrollJourneyCardPose {
  offset: number;
  translateX: number;
  translateY: number;
  translateZ: number;
  rotateX: number;
  rotateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
  isActive: boolean;
  isInteractive: boolean;
  isVisible: boolean;
}

/**
 * Compute deterministic 3D spatial pose for a memory card inside the scroll-driven
 * perspective stage based on continuous scroll index `activeFloat` in [0, N - 1].
 * - Active card (offset ≈ 0) approaches viewer at Z = 0, centered, full opacity.
 * - Upcoming cards (offset > 0) sit deeper in -Z with alternating horizontal offset
 *   and inward perspective rotation so visitors see upcoming memories approaching.
 * - Passed cards (offset < 0) glide past +Z and dissolve cleanly without blocking clicks.
 */
export function computeScrollJourneyCardPose(
  cardIndex: number,
  activeFloat: number
): ScrollJourneyCardPose {
  const safeFloat = Number.isFinite(activeFloat) ? activeFloat : 0;
  const offset = cardIndex - safeFloat;
  const absOffset = Math.abs(offset);
  const side = cardIndex % 2 === 0 ? -1 : 1;

  if (offset >= 0) {
    const clampedDepth = Math.min(offset, 2.4);
    const translateX = Number((side * clampedDepth * 195).toFixed(2));
    const translateY = Number((-clampedDepth * 16).toFixed(2));
    const translateZ = Number((-clampedDepth * 280).toFixed(2));
    const rotateY = Number((-side * Math.min(offset, 2.0) * 10.5).toFixed(2));
    const rotateX = Number((Math.min(offset, 2.0) * 2.0).toFixed(2));
    const scale = Number(Math.max(0.64, 1 - clampedDepth * 0.145).toFixed(4));
    // Stay fully solid near front stage (offset <= 0.35) so deeper cards never bleed through the paper mat
    const fadeOffset = Math.max(0, offset - 0.35);
    const opacity =
      offset <= 2.35 ? Number(Math.max(0, 1 - fadeOffset * 0.46).toFixed(3)) : 0;

    return {
      offset: Number(offset.toFixed(4)),
      translateX,
      translateY,
      translateZ,
      rotateX,
      rotateY,
      scale,
      opacity,
      zIndex: Math.max(1, Math.round(40 - offset * 10)),
      isActive: absOffset < 0.48,
      isInteractive: absOffset < 0.48,
      isVisible: opacity > 0.015,
    };
  }

  // Passed card: glides swiftly off-axis toward the viewer and dissolves cleanly before ghosting
  const passed = Math.min(absOffset, 1.0);
  const translateX = Number((-side * passed * 220).toFixed(2));
  const translateY = Number((-passed * 44).toFixed(2));
  const translateZ = Number((passed * 220).toFixed(2));
  const rotateY = Number((side * passed * 9.5).toFixed(2));
  const rotateX = Number((-passed * 2.5).toFixed(2));
  const scale = Number((1 + passed * 0.065).toFixed(4));
  const opacity = Number(Math.max(0, 1 - absOffset * 2.25).toFixed(3));

  return {
    offset: Number(offset.toFixed(4)),
    translateX,
    translateY,
    translateZ,
    rotateX,
    rotateY,
    scale,
    opacity,
    zIndex: Math.max(1, Math.round(42 + absOffset * 4)),
    isActive: absOffset < 0.48,
    isInteractive: absOffset < 0.36,
    isVisible: opacity > 0.015,
  };
}

export interface HeroCompanionPose {
  x: number;
  y: number;
  z: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
}

/**
 * Compute gentle 3D floating + mouse-tracking + scroll-drift pose for the
 * hero's layered companion memory plates at distinct translateZ planes.
 */
export function computeHeroCompanionPose(
  role: 'prev' | 'next',
  tiltNx: number,
  tiltNy: number,
  hoverAmt: number,
  floatPhaseSec: number,
  scrollProgress: number,
  reducedMotion = false
): HeroCompanionPose {
  const cx = Math.max(-0.5, Math.min(0.5, Number.isFinite(tiltNx) ? tiltNx : 0));
  const cy = Math.max(-0.5, Math.min(0.5, Number.isFinite(tiltNy) ? tiltNy : 0));
  const hover = Math.max(0, Math.min(1.05, Number.isFinite(hoverAmt) ? hoverAmt : 0));
  const scroll = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  const t = reducedMotion || !Number.isFinite(floatPhaseSec) ? 0 : floatPhaseSec;

  if (role === 'prev') {
    const floatY = reducedMotion ? 0 : Math.sin(t * 0.78) * 5.5;
    const floatX = reducedMotion ? 0 : Math.cos(t * 0.52) * 3.2;
    return {
      x: Number((floatX + cx * 18 * hover).toFixed(2)),
      y: Number((floatY + cy * 12 * hover - scroll * 26).toFixed(2)),
      z: Number((26 + hover * 34).toFixed(2)),
      rotateX: Number((-cy * 6.5 * hover).toFixed(2)),
      rotateY: Number((-6 + cx * 6.5 * hover).toFixed(2)),
      rotateZ: -2.2,
    };
  }

  const floatY = reducedMotion ? 0 : Math.sin(t * 0.64 + 1.8) * 6.5;
  const floatX = reducedMotion ? 0 : Math.cos(t * 0.48 + 1.1) * 3.8;
  return {
    x: Number((floatX + cx * 26 * hover).toFixed(2)),
    y: Number((floatY + cy * 16 * hover - scroll * 42).toFixed(2)),
    z: Number((52 + hover * 46).toFixed(2)),
    rotateX: Number((-cy * 7.5 * hover).toFixed(2)),
    rotateY: Number((-8.5 + cx * 8.0 * hover).toFixed(2)),
    rotateZ: 1.8,
  };
}
