export type HoverEdge = 'top' | 'bottom' | 'left' | 'right';

export interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagneticOffset {
  x: number;
  y: number;
}

/**
 * Determines which edge of a rectangular control the pointer crossed on enter/leave,
 * normalized by aspect ratio so wide navigation pills still register top/bottom sweeps
 * accurately while horizontal sweeps from left/right trigger side waves.
 */
export function detectHoverEdge(
  clientX: number,
  clientY: number,
  rect: BoxRect
): HoverEdge {
  if (rect.width <= 0 || rect.height <= 0) {
    return 'bottom';
  }

  const nx = (clientX - rect.left) / rect.width - 0.5;
  const ny = (clientY - rect.top) / rect.height - 0.5;

  // Weight horizontal edges slightly lower on wide pills so vertical entry feels natural
  const aspect = rect.width / rect.height;
  const horizWeight = aspect > 1.8 ? 0.72 : 1;

  if (Math.abs(nx) * horizWeight > Math.abs(ny)) {
    return nx < 0 ? 'left' : 'right';
  }
  return ny < 0 ? 'top' : 'bottom';
}

/**
 * Computes a restrained magnetic translation offset toward the cursor inside a control.
 */
export function computeMagneticOffset(
  clientX: number,
  clientY: number,
  rect: BoxRect,
  maxShiftX = 5,
  maxShiftY = 3.5
): MagneticOffset {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }

  const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

  return {
    x: Number((nx * maxShiftX).toFixed(2)),
    y: Number((ny * maxShiftY).toFixed(2)),
  };
}

/**
 * Computes a gentle velocity-sensitive tilt angle (in degrees) for floating row preview plates,
 * inspired by laboiteaslides.fr's rotated hover previews.
 */
export function computePreviewTiltDeg(
  deltaX: number,
  baseDeg = -2.5,
  maxSwingDeg = 7
): number {
  const swing = Math.max(-maxSwingDeg, Math.min(maxSwingDeg, deltaX * 0.28));
  return Number((baseDeg + swing).toFixed(2));
}

export interface CursorTargetDescriptor {
  isMedia: boolean;
  isControl: boolean;
  label?: string;
}

export interface ResolvedCursorMode {
  mode: 'none' | 'media' | 'control';
  label: string;
}

/**
 * Resolves the editorial cursor state from the hovered target descriptor.
 * Media lenses take precedence over control halos; unknown targets stay hidden.
 */
export function resolveCursorMode(descriptor: CursorTargetDescriptor): ResolvedCursorMode {
  if (descriptor.isMedia) {
    const cleaned = descriptor.label?.trim();
    return {
      mode: 'media',
      label: cleaned && cleaned.length > 0 ? cleaned : 'VIEW MEMORY',
    };
  }
  if (descriptor.isControl) {
    return {
      mode: 'control',
      label: '',
    };
  }
  return {
    mode: 'none',
    label: '',
  };
}
