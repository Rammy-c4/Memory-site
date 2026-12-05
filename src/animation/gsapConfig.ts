import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { Draggable } from 'gsap/Draggable';

let pluginsRegistered = false;

/**
 * Register core GSAP plugins once on the client.
 * Safe to invoke from SSR/test environments (no-op when window is undefined).
 */
export function ensureGsapPlugins(): void {
  if (pluginsRegistered || typeof window === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger, Flip, Draggable);
  ScrollTrigger.config({
    ignoreMobileResize: true,
  });
  pluginsRegistered = true;
}

ensureGsapPlugins();

export const GSAP_EASE = {
  editorial: 'power3.out',
  cinematic: 'expo.out',
  smooth: 'power2.out',
  inOut: 'power2.inOut',
} as const;

export const GSAP_DURATION = {
  fast: 0.28,
  base: 0.52,
  slow: 0.78,
  reveal: 0.68,
} as const;

/**
 * Returns true when the user prefers reduced motion.
 */
export function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface LenisConfigOptions {
  duration: number;
  easing: (t: number) => number;
  orientation: 'vertical';
  gestureOrientation: 'vertical';
  smoothWheel: boolean;
  wheelMultiplier: number;
  touchMultiplier: number;
  autoRaf: false;
}

/**
 * Editorial Lenis smooth-scroll configuration designed to pair with GSAP's ticker.
 * `autoRaf: false` guarantees Lenis never starts a competing requestAnimationFrame loop.
 */
export function getLenisOptions(): LenisConfigOptions {
  return {
    duration: 0.78,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.4,
    autoRaf: false,
  };
}

export interface BlurTextToken {
  text: string;
  isAccent: boolean;
  key: string;
}

/**
 * Split heading text into individual word tokens while flagging an optional
 * accent word/phrase (e.g. "Events", "Gallery", "History") for editorial styling.
 */
export function splitBlurTextSegments(
  text: string,
  accentWord?: string
): BlurTextToken[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const normalizedAccent = accentWord?.trim().toLowerCase() ?? '';

  return words.map((word, idx) => {
    const cleanWord = word.replace(/[^a-z0-9&-]/gi, '').toLowerCase();
    return {
      text: word,
      isAccent: Boolean(normalizedAccent && cleanWord === normalizedAccent),
      key: `${idx}-${word}`,
    };
  });
}

export { gsap, ScrollTrigger, Flip, Draggable };
