import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { getPrefersReducedMotion, gsap } from '../animation/gsapConfig';
import {
  computeMagneticOffset,
  detectHoverEdge,
  type HoverEdge,
} from '../utils/boiteHover';

export type LiquidHoverTone = 'ink' | 'blue' | 'light-blue' | 'ivory';

interface UseLiquidHoverOptions {
  /** Whether the control is currently in its active/selected state (disables dome fill when already filled) */
  disabled?: boolean;
  /** Magnetic pull in pixels on X axis */
  magneticX?: number;
  /** Magnetic pull in pixels on Y axis */
  magneticY?: number;
  /** Round icon buttons get subtle symmetric pull */
  round?: boolean;
}

/**
 * Direction-aware curved liquid-dome wave fill + subtle magnetic pointer follow,
 * directly adapted from laboiteaslides.fr's signature button/nav hover interaction.
 */
export function useLiquidHover<T extends HTMLElement>({
  disabled = false,
  magneticX = 4.5,
  magneticY = 3,
  round = false,
}: UseLiquidHoverOptions = {}) {
  const elRef = useRef<T | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const magnetXRef = useRef<gsap.QuickToFunc | null>(null);
  const magnetYRef = useRef<gsap.QuickToFunc | null>(null);
  const domeProxyRef = useRef({ progress: 0 });
  const [edge, setEdge] = useState<HoverEdge>('bottom');
  const [hovered, setHovered] = useState(false);

  const isFinePointer = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !getPrefersReducedMotion();

  useEffect(() => {
    const el = elRef.current;
    if (!el || disabled || !isFinePointer()) {
      magnetXRef.current = null;
      magnetYRef.current = null;
      return;
    }

    magnetXRef.current = gsap.quickTo(el, 'x', {
      duration: 0.42,
      ease: 'power3.out',
    });
    magnetYRef.current = gsap.quickTo(el, 'y', {
      duration: 0.42,
      ease: 'power3.out',
    });

    return () => {
      tweenRef.current?.kill();
      gsap.set(el, { x: 0, y: 0, clearProps: 'transform' });
      magnetXRef.current = null;
      magnetYRef.current = null;
    };
  }, [disabled]);

  const setDomeProgress = useCallback((pct: number) => {
    const el = elRef.current;
    if (el) {
      el.style.setProperty('--dome-progress', `${pct.toFixed(2)}%`);
    }
  }, []);

  const handlePointerEnter = useCallback(
    (e: ReactPointerEvent<T>) => {
      if (disabled || e.pointerType !== 'mouse' || !isFinePointer()) return;
      const el = elRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const entryEdge = detectHoverEdge(e.clientX, e.clientY, rect);
      setEdge(entryEdge);
      setHovered(true);

      tweenRef.current?.kill();
      domeProxyRef.current.progress = 0;
      setDomeProgress(0);
      tweenRef.current = gsap.to(domeProxyRef.current, {
        progress: 50,
        duration: 0.46,
        ease: 'power3.out',
        onUpdate: () => setDomeProgress(domeProxyRef.current.progress),
      });

      const shift = computeMagneticOffset(
        e.clientX,
        e.clientY,
        rect,
        round ? magneticX * 0.9 : magneticX,
        round ? magneticX * 0.9 : magneticY
      );
      magnetXRef.current?.(shift.x);
      magnetYRef.current?.(shift.y);
    },
    [disabled, magneticX, magneticY, round, setDomeProgress]
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<T>) => {
      if (disabled || e.pointerType !== 'mouse' || !isFinePointer()) return;
      const el = elRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const shift = computeMagneticOffset(
        e.clientX,
        e.clientY,
        rect,
        round ? magneticX * 0.9 : magneticX,
        round ? magneticX * 0.9 : magneticY
      );
      magnetXRef.current?.(shift.x);
      magnetYRef.current?.(shift.y);
    },
    [disabled, magneticX, magneticY, round]
  );

  const handlePointerLeave = useCallback(
    (e: ReactPointerEvent<T>) => {
      const el = elRef.current;
      setHovered(false);
      magnetXRef.current?.(0);
      magnetYRef.current?.(0);

      if (disabled || !el || !isFinePointer()) return;

      const rect = el.getBoundingClientRect();
      const exitEdge = detectHoverEdge(e.clientX, e.clientY, rect);
      // Invert edge for exit so the curved dome sweeps out toward the cursor's departure side
      const oppositeEdge: Record<HoverEdge, HoverEdge> = {
        top: 'bottom',
        bottom: 'top',
        left: 'right',
        right: 'left',
      };
      setEdge(oppositeEdge[exitEdge]);

      tweenRef.current?.kill();
      domeProxyRef.current.progress = Math.max(domeProxyRef.current.progress, 50);
      tweenRef.current = gsap.to(domeProxyRef.current, {
        progress: 100,
        duration: 0.42,
        ease: 'power2.out',
        onUpdate: () => setDomeProgress(domeProxyRef.current.progress),
        onComplete: () => {
          domeProxyRef.current.progress = 0;
          setDomeProgress(0);
        },
      });
    },
    [disabled, setDomeProgress]
  );

  return {
    ref: elRef,
    edge,
    hovered,
    handlers: {
      onPointerEnter: handlePointerEnter,
      onPointerMove: handlePointerMove,
      onPointerLeave: handlePointerLeave,
    },
  };
}

interface LiquidButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: LiquidHoverTone;
  round?: boolean;
  disableLiquid?: boolean;
  magneticX?: number;
  magneticY?: number;
  children: ReactNode;
}

export function LiquidHoverButton({
  tone = 'ink',
  round = false,
  disableLiquid = false,
  magneticX = 4.5,
  magneticY = 3,
  className = '',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: LiquidButtonProps) {
  const { ref, edge, hovered, handlers } = useLiquidHover<HTMLButtonElement>({
    disabled: disableLiquid,
    magneticX,
    magneticY,
    round,
  });

  return (
    <button
      ref={ref}
      data-boite-hover={disableLiquid ? undefined : 'true'}
      data-hover-edge={edge}
      data-hover-tone={tone}
      onPointerEnter={(e) => {
        handlers.onPointerEnter(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        handlers.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlers.onPointerLeave(e);
        onPointerLeave?.(e);
      }}
      className={`${disableLiquid ? '' : 'boite-liquid-btn'} ${
        hovered && !disableLiquid ? 'is-hovered' : ''
      } ${round ? 'is-round' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface LiquidLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  tone?: LiquidHoverTone;
  round?: boolean;
  disableLiquid?: boolean;
  magneticX?: number;
  magneticY?: number;
  children: ReactNode;
}

export function LiquidHoverLink({
  tone = 'ink',
  round = false,
  disableLiquid = false,
  magneticX = 4.5,
  magneticY = 3,
  className = '',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: LiquidLinkProps) {
  const { ref, edge, hovered, handlers } = useLiquidHover<HTMLAnchorElement>({
    disabled: disableLiquid,
    magneticX,
    magneticY,
    round,
  });

  return (
    <a
      ref={ref}
      data-boite-hover={disableLiquid ? undefined : 'true'}
      data-hover-edge={edge}
      data-hover-tone={tone}
      onPointerEnter={(e) => {
        handlers.onPointerEnter(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        handlers.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlers.onPointerLeave(e);
        onPointerLeave?.(e);
      }}
      className={`${disableLiquid ? '' : 'boite-liquid-btn'} ${
        hovered && !disableLiquid ? 'is-hovered' : ''
      } ${round ? 'is-round' : ''} ${className}`}
      {...rest}
    >
      {children}
    </a>
  );
}
