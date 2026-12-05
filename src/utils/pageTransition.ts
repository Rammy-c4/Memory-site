import type { PublicRoute } from '../types/archive';
import { serializeHashRoute } from './archiveLogic';

export type SeamlessDirection = 1 | -1;

export interface SeamlessTransitionMotion {
  direction: SeamlessDirection;
  /** Outgoing page horizontal parallax travel in vw */
  exitXvw: number;
  /** Outgoing page gentle depth recede scale */
  exitScale: number;
  /** Outgoing page end opacity before cleanup */
  exitEndOpacity: number;
  /** Outgoing page duration in seconds */
  exitDurationSec: number;
  /** Incoming page starting horizontal parallax offset in vw */
  enterFromXvw: number;
  /** Incoming page starting subtle scale settle */
  enterFromScale: number;
  /** Incoming page starting CSS clip-path inset for seamless edge reveal */
  enterFromClipPath: string;
  /** Incoming page settled CSS clip-path inset */
  enterToClipPath: string;
  /** Incoming page duration in seconds */
  enterDurationSec: number;
  /** Sunlit glass prism edge glint sweep duration in seconds */
  ribbonDurationSec: number;
}

const ROUTE_NAV_ORDER: Record<PublicRoute['view'], number> = {
  home: 0,
  explore: 1,
  story: 2,
  event: 3,
  admin: 4,
};

/**
 * Return the horizontal navigation order index matching the top floating bar:
 * Home (0) -> Explore (1) -> Our Story (2) -> Event Detail (3).
 */
export function getSeamlessNavOrder(view: PublicRoute['view']): number {
  return ROUTE_NAV_ORDER[view] ?? 0;
}

/**
 * Determine seamless spatial glide direction (+1 moves forward/leftward as next page
 * sweeps in from the right; -1 mirrors smoothly when navigating back toward Home).
 */
export function getSeamlessDirection(
  from: PublicRoute,
  to: PublicRoute
): SeamlessDirection {
  const fromRank = getSeamlessNavOrder(from.view);
  const toRank = getSeamlessNavOrder(to.view);
  return toRank >= fromRank ? 1 : -1;
}

/**
 * Decide whether navigating from `from` to `to` should play the seamless spatial
 * dual-page glide transition.
 * - Skips when `prefers-reduced-motion` is enabled
 * - Skips when entering or leaving Admin
 * - Skips when navigating to the exact same serialized route
 */
export function shouldRunSeamlessTransition(
  from: PublicRoute,
  to: PublicRoute,
  reducedMotion: boolean
): boolean {
  if (reducedMotion) return false;
  if (from.view === 'admin' || to.view === 'admin') return false;
  return serializeHashRoute(from) !== serializeHashRoute(to);
}

/**
 * Compute pure GPU-composited (`transform`, `clip-path`, `opacity`) spatial glide
 * parameters so the incoming page sweeps directly across the outgoing page over the
 * shared sunlit daylight canvas with zero loading screen, zero text double-exposure,
 * and zero software blur lag.
 */
export function computeSeamlessTransitionMotion(
  direction: SeamlessDirection,
  reducedMotion = false
): SeamlessTransitionMotion {
  if (reducedMotion) {
    return {
      direction,
      exitXvw: 0,
      exitScale: 1,
      exitEndOpacity: 1,
      exitDurationSec: 0,
      enterFromXvw: 0,
      enterFromScale: 1,
      enterFromClipPath: 'inset(0% 0% 0% 0%)',
      enterToClipPath: 'inset(0% 0% 0% 0%)',
      enterDurationSec: 0,
      ribbonDurationSec: 0,
    };
  }

  return {
    direction,
    exitXvw: Number((-direction * 14).toFixed(2)),
    exitScale: 0.965,
    exitEndOpacity: 0.42,
    exitDurationSec: 0.66,
    enterFromXvw: Number((direction * 8.5).toFixed(2)),
    enterFromScale: 1.016,
    // Forward (+1): incoming page reveals cleanly from the right edge -> full frame.
    // Reverse (-1): incoming page reveals cleanly from the left edge -> full frame.
    enterFromClipPath:
      direction > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)',
    enterToClipPath: 'inset(0% 0% 0% 0%)',
    enterDurationSec: 0.68,
    ribbonDurationSec: 0.68,
  };
}
