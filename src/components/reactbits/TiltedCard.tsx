import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getPrefersReducedMotion } from '../../animation/gsapConfig';
import {
  HOVER_SPRING_PRESETS,
  computeSplitDepthCardOffsets,
  isSpringAtRest,
  stepSpring,
  type SpringAxis,
} from '../../utils/motion';
import { useFinePointerDesktop } from './Magnet';

interface TiltedCardProps {
  children: ReactNode;
  className?: string;
  /** Controlled 3D tilt intensity multiplier (defaults to tasteful 0.85 -> ~±3.6deg max) */
  intensity?: number;
  sheenTone?: 'cream' | 'dark';
  enableGlare?: boolean;
  innerDepth?: boolean;
  testId?: string;
}

/**
 * Lightweight shared pointer-continuity state across neighbouring TiltedCards.
 * Preserves directional momentum when gliding directly from one card onto another
 * without ever teleporting or snapping card angles.
 */
const sharedPointerContinuity = {
  lastClientX: 0,
  lastClientY: 0,
  lastTime: 0,
  vx: 0,
  vy: 0,
};

function recordSharedPointer(clientX: number, clientY: number) {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const dt = (now - sharedPointerContinuity.lastTime) / 1000;
  if (sharedPointerContinuity.lastTime > 0 && dt > 0.004 && dt < 0.25) {
    const rawVx = (clientX - sharedPointerContinuity.lastClientX) / dt;
    const rawVy = (clientY - sharedPointerContinuity.lastClientY) / dt;
    // Smoothly clamp shared cursor velocity (px/s) for subtle momentum carry-through
    sharedPointerContinuity.vx = Math.max(-1400, Math.min(1400, rawVx));
    sharedPointerContinuity.vy = Math.max(-1400, Math.min(1400, rawVy));
  } else {
    sharedPointerContinuity.vx = 0;
    sharedPointerContinuity.vy = 0;
  }
  sharedPointerContinuity.lastClientX = clientX;
  sharedPointerContinuity.lastClientY = clientY;
  sharedPointerContinuity.lastTime = now;
}

/**
 * Physically continuous 3D perspective card driven by critically damped spring physics:
 * - Decouples 3D tilt/depth, hover elevation/image magnification, light position, and light opacity.
 * - Smooth ease-out acceleration on enter; gentler, unhurried settling motion on leave.
 * - Re-entering a settling card preserves velocity and position with zero snap or restart from zero.
 * - Seeds light coordinates right at the cursor entry point when unlit so reflections bloom in place,
 *   and fades them softly at the exit edge on leave instead of snapping back to center.
 * - Drives `--tilt-media-scale` directly from the hover spring so image magnification never clashes
 *   with CSS `:hover` transitions.
 * - Self-stopping rAF loop with zero idle CPU usage; completely disabled on touch & reduced motion.
 */
export function TiltedCard({
  children,
  className = '',
  intensity = 0.85,
  sheenTone = 'cream',
  enableGlare = true,
  innerDepth = true,
  testId,
}: TiltedCardProps) {
  const finePointer = useFinePointerDesktop();
  const active = finePointer && !getPrefersReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const [tilted, setTilted] = useState(false);

  const stateRef = useRef<{
    tiltX: SpringAxis;
    tiltY: SpringAxis;
    hover: SpringAxis;
    lightX: SpringAxis;
    lightY: SpringAxis;
    sheen: SpringAxis;
    targetTiltX: number;
    targetTiltY: number;
    targetHover: number;
    targetLightX: number;
    targetLightY: number;
    targetSheen: number;
    hovered: boolean;
    lastTime: number;
    rafId: number;
  }>({
    tiltX: { value: 0, velocity: 0 },
    tiltY: { value: 0, velocity: 0 },
    hover: { value: 0, velocity: 0 },
    lightX: { value: 0, velocity: 0 },
    lightY: { value: 0, velocity: 0 },
    sheen: { value: 0, velocity: 0 },
    targetTiltX: 0,
    targetTiltY: 0,
    targetHover: 0,
    targetLightX: 0,
    targetLightY: 0,
    targetSheen: 0,
    hovered: false,
    lastTime: 0,
    rafId: 0,
  });

  const applyFrame = useCallback(
    (
      tiltNx: number,
      tiltNy: number,
      hoverAmt: number,
      lightNx: number,
      lightNy: number,
      sheenAmt: number
    ) => {
      const card = cardRef.current;
      if (!card) return;

      const clampedHover = Math.max(0, Math.min(1.05, hoverAmt));
      const clampedSheen = Math.max(0, Math.min(1, sheenAmt));
      const boundedIntensity = Math.max(0.35, Math.min(1.15, intensity));
      const d = computeSplitDepthCardOffsets(
        tiltNx,
        tiltNy,
        lightNx,
        lightNy,
        boundedIntensity
      );

      const liftY = -5.5 * clampedHover;
      const cardScale = 1 + 0.015 * clampedHover;
      const mediaScale = 1 + 0.056 * clampedHover;
      const rotX = d.rotateX * clampedHover;
      const rotY = d.rotateY * clampedHover;

      card.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(
        3
      )}deg) rotateY(${rotY.toFixed(3)}deg) scale3d(${cardScale.toFixed(4)}, ${cardScale.toFixed(
        4
      )}, 1)`;
      card.style.setProperty('--tilt-media-scale', mediaScale.toFixed(4));

      if (innerDepth) {
        const mediaX = (d.mediaX * clampedHover).toFixed(2);
        const mediaY = (d.mediaY * clampedHover).toFixed(2);
        const overlayX = (d.overlayX * clampedHover).toFixed(2);
        const overlayY = (d.overlayY * clampedHover).toFixed(2);
        card.style.setProperty('--tilt-media-x', `${mediaX}px`);
        card.style.setProperty('--tilt-media-y', `${mediaY}px`);
        card.style.setProperty('--tilt-overlay-x', `${overlayX}px`);
        card.style.setProperty('--tilt-overlay-y', `${overlayY}px`);
      }

      const sheen = sheenRef.current;
      if (sheen && enableGlare) {
        sheen.style.opacity = clampedSheen.toFixed(3);
        sheen.style.setProperty('--sheen-x', `${d.sheenXPercent.toFixed(2)}%`);
        sheen.style.setProperty('--sheen-y', `${d.sheenYPercent.toFixed(2)}%`);
        sheen.style.setProperty('--sheen-angle', `${d.glareAngleDeg.toFixed(1)}deg`);
      }
    },
    [intensity, innerDepth, enableGlare]
  );

  const resetDom = useCallback(() => {
    const card = cardRef.current;
    if (card) {
      card.style.transform = '';
      card.style.removeProperty('--tilt-media-scale');
      card.style.removeProperty('--tilt-media-x');
      card.style.removeProperty('--tilt-media-y');
      card.style.removeProperty('--tilt-overlay-x');
      card.style.removeProperty('--tilt-overlay-y');
    }
    const sheen = sheenRef.current;
    if (sheen) {
      sheen.style.opacity = '0';
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const s = stateRef.current;
      s.rafId = 0;

      const dt =
        s.lastTime > 0
          ? Math.min(0.05, Math.max(0.004, (now - s.lastTime) / 1000))
          : 1 / 60;
      s.lastTime = now;

      const tiltCfg = s.hovered
        ? HOVER_SPRING_PRESETS.cardTiltEnter
        : HOVER_SPRING_PRESETS.cardTiltLeave;
      const hoverCfg = s.hovered
        ? HOVER_SPRING_PRESETS.cardPresenceEnter
        : HOVER_SPRING_PRESETS.cardPresenceLeave;
      const lightPosCfg = s.hovered
        ? HOVER_SPRING_PRESETS.lightPosEnter
        : HOVER_SPRING_PRESETS.lightPosLeave;
      const sheenCfg = s.hovered
        ? HOVER_SPRING_PRESETS.lightOpacityEnter
        : HOVER_SPRING_PRESETS.lightOpacityLeave;

      s.tiltX = stepSpring(s.tiltX, s.targetTiltX, dt, tiltCfg);
      s.tiltY = stepSpring(s.tiltY, s.targetTiltY, dt, tiltCfg);
      s.hover = stepSpring(s.hover, s.targetHover, dt, hoverCfg);
      s.lightX = stepSpring(s.lightX, s.targetLightX, dt, lightPosCfg);
      s.lightY = stepSpring(s.lightY, s.targetLightY, dt, lightPosCfg);
      s.sheen = stepSpring(s.sheen, s.targetSheen, dt, sheenCfg);

      const settled =
        isSpringAtRest(s.tiltX, s.targetTiltX, tiltCfg.precision) &&
        isSpringAtRest(s.tiltY, s.targetTiltY, tiltCfg.precision) &&
        isSpringAtRest(s.hover, s.targetHover, hoverCfg.precision) &&
        isSpringAtRest(s.lightX, s.targetLightX, lightPosCfg.precision) &&
        isSpringAtRest(s.lightY, s.targetLightY, lightPosCfg.precision) &&
        isSpringAtRest(s.sheen, s.targetSheen, sheenCfg.precision);

      if (settled) {
        s.tiltX = { value: s.targetTiltX, velocity: 0 };
        s.tiltY = { value: s.targetTiltY, velocity: 0 };
        s.hover = { value: s.targetHover, velocity: 0 };
        s.lightX = { value: s.targetLightX, velocity: 0 };
        s.lightY = { value: s.targetLightY, velocity: 0 };
        s.sheen = { value: s.targetSheen, velocity: 0 };
        s.lastTime = 0;

        if (!s.hovered && s.targetHover === 0 && s.targetSheen === 0) {
          resetDom();
        } else {
          applyFrame(
            s.tiltX.value,
            s.tiltY.value,
            s.hover.value,
            s.lightX.value,
            s.lightY.value,
            s.sheen.value
          );
        }
        return;
      }

      applyFrame(
        s.tiltX.value,
        s.tiltY.value,
        s.hover.value,
        s.lightX.value,
        s.lightY.value,
        s.sheen.value
      );
      s.rafId = window.requestAnimationFrame(tick);
    },
    [applyFrame, resetDom]
  );

  const scheduleTick = useCallback(() => {
    const s = stateRef.current;
    if (!s.rafId && typeof window !== 'undefined') {
      s.rafId = window.requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    if (!active) {
      const s = stateRef.current;
      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
      s.tiltX = { value: 0, velocity: 0 };
      s.tiltY = { value: 0, velocity: 0 };
      s.hover = { value: 0, velocity: 0 };
      s.lightX = { value: 0, velocity: 0 };
      s.lightY = { value: 0, velocity: 0 };
      s.sheen = { value: 0, velocity: 0 };
      s.targetTiltX = 0;
      s.targetTiltY = 0;
      s.targetHover = 0;
      s.targetLightX = 0;
      s.targetLightY = 0;
      s.targetSheen = 0;
      s.hovered = false;
      s.lastTime = 0;
      resetDom();
      setTilted(false);
    }

    return () => {
      const s = stateRef.current;
      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };
  }, [active, resetDom]);

  const updatePointerTarget = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!active || e.pointerType !== 'mouse') return;
      // Measure the untransformed outer wrapper so tilt never feeds back into coordinates
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      recordSharedPointer(e.clientX, e.clientY);

      const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

      const s = stateRef.current;
      const wasHovered = s.hovered;

      if (!wasHovered) {
        // When light is effectively off, place light origin directly under the entry cursor
        // so the reflection blooms smoothly in place without jumping across the image.
        // Tilt & hover NEVER teleport or reset — they continue seamlessly from current values.
        if (s.sheen.value < 0.04) {
          s.lightX = { value: nx, velocity: 0 };
          s.lightY = { value: ny, velocity: 0 };
        }
        // Subtle directional momentum carry-through when gliding from a neighbouring card
        if (s.hover.value < 0.04 && Math.abs(s.tiltX.velocity) < 0.02) {
          const carryX = Math.max(-0.35, Math.min(0.35, sharedPointerContinuity.vx / 2600));
          const carryY = Math.max(-0.35, Math.min(0.35, sharedPointerContinuity.vy / 2600));
          s.tiltX.velocity = carryX;
          s.tiltY.velocity = carryY;
        }
        setTilted(true);
      }

      s.hovered = true;
      s.targetTiltX = nx;
      s.targetTiltY = ny;
      s.targetHover = 1;
      s.targetLightX = nx;
      s.targetLightY = ny;
      s.targetSheen = 1;
      scheduleTick();
    },
    [active, scheduleTick]
  );

  const handlePointerLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse') {
        recordSharedPointer(e.clientX, e.clientY);
      }
      const s = stateRef.current;
      s.hovered = false;
      // Return tilt and hover elevation smoothly to rest while keeping the fading
      // highlight near the exit edge so light never snaps backward across the image.
      s.targetTiltX = 0;
      s.targetTiltY = 0;
      s.targetHover = 0;
      s.targetLightX = s.lightX.value * 0.88;
      s.targetLightY = s.lightY.value * 0.88;
      s.targetSheen = 0;
      scheduleTick();
      setTilted(false);
    },
    [scheduleTick]
  );

  const sheenBackground =
    sheenTone === 'dark'
      ? 'radial-gradient(380px circle at var(--sheen-x, 50%) var(--sheen-y, 50%), rgba(185, 212, 236, 0.2), rgba(255, 248, 236, 0.08) 38%, transparent 72%), linear-gradient(var(--sheen-angle, 122deg), transparent 32%, rgba(255, 255, 255, 0.1) 50%, transparent 68%)'
      : 'radial-gradient(380px circle at var(--sheen-x, 50%) var(--sheen-y, 50%), rgba(255, 255, 255, 0.34), rgba(164, 198, 228, 0.16) 40%, transparent 72%), linear-gradient(var(--sheen-angle, 122deg), transparent 30%, rgba(255, 248, 236, 0.22) 50%, transparent 70%)';

  return (
    <div
      ref={wrapperRef}
      style={{ perspective: '1050px' }}
      onPointerEnter={updatePointerTarget}
      onPointerMove={updatePointerTarget}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      <div
        ref={cardRef}
        data-testid={testId}
        data-tilted={tilted ? 'true' : 'false'}
        data-tilt-spring={active ? 'active' : 'off'}
        className="relative"
      >
        {children}

        {active && enableGlare && (
          <div
            ref={sheenRef}
            data-tilt-sheen="true"
            aria-hidden="true"
            style={{
              opacity: 0,
              backgroundImage: sheenBackground,
            }}
            className={`pointer-events-none absolute inset-0 z-20 ${
              sheenTone === 'cream' ? 'rounded-[24px]' : 'rounded-[22px]'
            }`}
          />
        )}
      </div>
    </div>
  );
}
