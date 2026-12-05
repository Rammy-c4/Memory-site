import { useEffect, useRef, useState } from 'react';
import { getPrefersReducedMotion } from '../animation/gsapConfig';
import {
  computeParticleStreak,
  getEventAmbientPalette,
  lerpRgb,
  type RgbTuple,
} from '../utils/cinematic3d';

interface AmbientParticlesCanvasProps {
  /** Event category used to smoothly tint ambient particles within the brand palette */
  accentCategory?: string;
  /** Surface tone so particle contrast stays subtle on both cream and chocolate sections */
  tone?: 'light' | 'dark';
  className?: string;
}

interface Particle {
  x: number; // normalized [0, 1]
  y: number; // normalized [0, 1]
  layer: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = near
  depth: number;
  radius: number;
  vx: number;
  vy: number;
  phase: number;
  useSecondary: boolean;
  alpha: number;
}

const LAYER_DEPTHS = [0.36, 0.68, 1.0] as const;
const PARTICLE_COUNT = 28;

function createParticles(): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const layer = (i % 3) as 0 | 1 | 2;
    const depth = LAYER_DEPTHS[layer];
    // Deterministic well-distributed seeding (golden-ratio Halton-like spread)
    const x = ((i * 0.61803398875 + 0.13) % 1 + 1) % 1;
    const y = ((i * 0.38196601125 + 0.27) % 1 + 1) % 1;
    const angle = (i * 2.39996) % (Math.PI * 2);
    const baseSpeed = (0.0045 + (i % 5) * 0.0014) * depth;

    particles.push({
      x,
      y,
      layer,
      depth,
      radius: layer === 0 ? 1.25 : layer === 1 ? 1.85 : 2.55,
      vx: Math.cos(angle) * baseSpeed,
      vy: -Math.abs(Math.sin(angle) * baseSpeed) - 0.0025 * depth,
      phase: i * 1.17,
      useSecondary: i % 2 === 1,
      alpha: layer === 0 ? 0.24 : layer === 1 ? 0.34 : 0.44,
    });
  }
  return particles;
}

/**
 * Lightweight 3-depth-layer ambient particle atmosphere:
 * - Slowly drifting light motes that react subtly to scroll velocity (elongating
 *   into delicate streaks only during brisk scrolling).
 * - Smoothly transitions RGB accent colors when the active featured event changes.
 * - Pauses rendering automatically when off-screen (IntersectionObserver) or tab hidden.
 * - Automatically disabled on mobile (<768px) and prefers-reduced-motion.
 */
export function AmbientParticlesCanvas({
  accentCategory,
  tone = 'light',
  className = '',
}: AmbientParticlesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetPaletteRef = useRef(getEventAmbientPalette(accentCategory));
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    targetPaletteRef.current = getEventAmbientPalette(accentCategory);
  }, [accentCategory]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const desktopMq = window.matchMedia('(min-width: 768px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(desktopMq.matches && !motionMq.matches && !getPrefersReducedMotion());
    sync();
    desktopMq.addEventListener('change', sync);
    motionMq.addEventListener('change', sync);
    return () => {
      desktopMq.removeEventListener('change', sync);
      motionMq.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const particles = createParticles();
    let currentPrimary: RgbTuple = [...targetPaletteRef.current.primary];
    let currentSecondary: RgbTuple = [...targetPaletteRef.current.secondary];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let isPageActive = !document.hidden;
    let rafId = 0;
    let lastTime = 0;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let smoothScrollVel = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(0.012, (now - lastScrollTime) / 1000);
      const rawVel = (y - lastScrollY) / dt;
      // Gently blend instantaneous scroll velocity without snapping
      smoothScrollVel = smoothScrollVel * 0.55 + Math.max(-2800, Math.min(2800, rawVel)) * 0.45;
      lastScrollY = y;
      lastScrollTime = now;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const render = (now: number) => {
      rafId = 0;
      if (!isVisible || !isPageActive) return;

      const dt = lastTime > 0 ? Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000)) : 1 / 60;
      lastTime = now;

      // Decay scroll velocity smoothly back to 0 when user stops scrolling
      smoothScrollVel *= Math.exp(-7.5 * dt);
      if (Math.abs(smoothScrollVel) < 4) smoothScrollVel = 0;

      // Smoothly transition ambient colors toward active featured event palette
      const colorStep = 1 - Math.exp(-2.8 * dt);
      currentPrimary = lerpRgb(currentPrimary, targetPaletteRef.current.primary, colorStep);
      currentSecondary = lerpRgb(currentSecondary, targetPaletteRef.current.secondary, colorStep);

      ctx.clearRect(0, 0, width, height);

      const alphaScale = tone === 'dark' ? 0.72 : 0.62;
      const scrollShiftNorm = (-smoothScrollVel * dt * 0.00018);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += dt * (0.55 + p.depth * 0.45);
        p.x += (p.vx + Math.sin(p.phase) * 0.003 * p.depth) * dt;
        p.y += p.vy * dt + scrollShiftNorm * p.depth;

        if (p.x < -0.04) p.x += 1.08;
        if (p.x > 1.04) p.x -= 1.08;
        if (p.y < -0.04) p.y += 1.08;
        if (p.y > 1.04) p.y -= 1.08;

        const px = p.x * width;
        const py = p.y * height;
        const rgb = p.useSecondary ? currentSecondary : currentPrimary;
        const twinkle = 0.78 + 0.22 * Math.sin(p.phase * 1.4);
        const alpha = p.alpha * alphaScale * twinkle;
        const streak = computeParticleStreak(smoothScrollVel, p.depth);

        if (streak > 1.18) {
          // Subtle light streak aligned with scroll direction
          const halfLen = p.radius * streak * 2.1;
          const grad = ctx.createLinearGradient(px, py - halfLen, px, py + halfLen);
          grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
          grad.addColorStop(0.5, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.radius * 1.35;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py - halfLen);
          ctx.lineTo(px, py + halfLen);
          ctx.stroke();
        } else {
          // Soft circular ambient light mote with delicate halo
          const haloR = p.radius * 3.2;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
          grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.42, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.42).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, haloR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (!rafId && isVisible && isPageActive) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const onVisibilityChange = () => {
      isPageActive = !document.hidden;
      if (isPageActive) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled, tone]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="ambient-particles-canvas"
      data-accent-category={accentCategory ?? 'default'}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
