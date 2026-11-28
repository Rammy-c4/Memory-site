import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from '../animation/gsapConfig';
import type { ArchiveEvent } from '../types/archive';
import {
  buildHeroGallerySlides,
  formatEditorialDate,
  getEventYear,
} from '../utils/archiveLogic';
import { preloadEventAssets, preloadImage } from '../utils/imagePreload';
import {
  EASE_EDITORIAL,
  HOVER_SPRING_PRESETS,
  computeHeroParallax,
  isSpringAtRest,
  stepSpring,
  wrapIndex,
  type SpringAxis,
} from '../utils/motion';
import { computeHeroCompanionPose } from '../utils/cinematic3d';
import { AmbientParticlesCanvas } from './AmbientParticlesCanvas';
import { ArchivalImage } from './ArchivalImage';
import { Magnet, useFinePointerDesktop } from './reactbits';

interface ArchiveShelfHeroProps {
  events: ArchiveEvent[];
  onOpenEvent: (event: ArchiveEvent) => void;
  onExploreAll?: () => void;
}

const AUTO_ADVANCE_MS = 7000;
const MANUAL_PAUSE_COOLDOWN_MS = 10000;

const photoStageVariants = {
  enter: (direction: 1 | -1) => ({
    opacity: 0,
    x: direction * 30,
    scale: 1.03,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.68,
      ease: EASE_EDITORIAL,
    },
  },
  exit: (direction: 1 | -1) => ({
    opacity: 0,
    x: direction * -24,
    scale: 0.99,
    transition: {
      duration: 0.44,
      ease: EASE_EDITORIAL,
    },
  }),
};

const metadataVariants = {
  enter: (direction: 1 | -1) => ({
    opacity: 0,
    y: direction > 0 ? 12 : -10,
  }),
  center: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.44,
      ease: EASE_EDITORIAL,
    },
  },
  exit: (direction: 1 | -1) => ({
    opacity: 0,
    y: direction > 0 ? -8 : 8,
    transition: {
      duration: 0.2,
      ease: EASE_EDITORIAL,
    },
  }),
};

export function ArchiveShelfHero({
  events,
  onOpenEvent,
}: ArchiveShelfHeroProps) {
  const shouldReduceMotion = useReducedMotion();
  const finePointer = useFinePointerDesktop();
  const pointerDepthEnabled = finePointer && !shouldReduceMotion && !getPrefersReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const frameOuterRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollParallaxRef = useRef<HTMLDivElement | null>(null);
  const photoLayerRef = useRef<HTMLDivElement | null>(null);
  const midFrameRef = useRef<HTMLDivElement | null>(null);
  const contentLayerRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const prevPlateRef = useRef<HTMLButtonElement | null>(null);
  const nextPlateRef = useRef<HTMLButtonElement | null>(null);
  const hoveredPlateRef = useRef<'prev' | 'next' | null>(null);
  const frozenPhaseRef = useRef<{ prev: number; next: number }>({ prev: 0, next: 0 });
  const scrollProgressRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const manualPauseTimerRef = useRef<number | null>(null);

  const pointerStateRef = useRef<{
    tiltX: SpringAxis;
    tiltY: SpringAxis;
    active: SpringAxis;
    lightX: SpringAxis;
    lightY: SpringAxis;
    sheen: SpringAxis;
    targetTiltX: number;
    targetTiltY: number;
    targetActive: number;
    targetLightX: number;
    targetLightY: number;
    targetSheen: number;
    inside: boolean;
    lastTime: number;
    rafId: number;
  }>({
    tiltX: { value: 0, velocity: 0 },
    tiltY: { value: 0, velocity: 0 },
    active: { value: 0, velocity: 0 },
    lightX: { value: 0, velocity: 0 },
    lightY: { value: 0, velocity: 0 },
    sheen: { value: 0, velocity: 0 },
    targetTiltX: 0,
    targetTiltY: 0,
    targetActive: 0,
    targetLightX: 0,
    targetLightY: 0,
    targetSheen: 0,
    inside: false,
    lastTime: 0,
    rafId: 0,
  });

  const slides = useMemo(() => buildHeroGallerySlides(events, 8), [events]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isHovering, setIsHovering] = useState(false);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

  const applyPointerDepthFrame = useCallback(
    (
      tiltNx: number,
      tiltNy: number,
      activeAmt: number,
      lightNx: number,
      lightNy: number,
      sheenAmt: number
    ) => {
      const clampedActive = Math.max(0, Math.min(1.05, activeAmt));
      const clampedSheen = Math.max(0, Math.min(1, sheenAmt));
      const p = computeHeroParallax(tiltNx, tiltNy);
      const lp = computeHeroParallax(lightNx, lightNy);
      const stage = stageRef.current;
      const photo = photoLayerRef.current;
      const midFrame = midFrameRef.current;
      const content = contentLayerRef.current;
      const spotlight = spotlightRef.current;

      if (stage) {
        const rx = p.rotateX * 0.42 * clampedActive;
        const ry = p.rotateY * 0.46 * clampedActive;
        stage.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      }

      if (photo) {
        const px = p.photoX * clampedActive;
        const py = p.photoY * clampedActive;
        const sc = 1 + 0.032 * clampedActive;
        photo.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${sc.toFixed(
          4
        )})`;
      }

      if (midFrame) {
        const mx = p.midFrameX * clampedActive;
        const my = p.midFrameY * clampedActive;
        midFrame.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0)`;
      }

      if (content) {
        const cx = p.contentX * 0.4 * clampedActive;
        const cy = p.contentY * 0.4 * clampedActive;
        content.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      }

      if (spotlight) {
        spotlight.style.opacity = clampedSheen.toFixed(3);
        spotlight.style.setProperty('--hero-spot-x', `${lp.spotXPercent.toFixed(2)}%`);
        spotlight.style.setProperty('--hero-spot-y', `${lp.spotYPercent.toFixed(2)}%`);
        spotlight.style.setProperty('--hero-glare-angle', `${lp.glareAngleDeg.toFixed(1)}deg`);
      }
    },
    []
  );

  const resetPointerDepthDom = useCallback(() => {
    if (stageRef.current) stageRef.current.style.transform = '';
    if (photoLayerRef.current) photoLayerRef.current.style.transform = '';
    if (midFrameRef.current) midFrameRef.current.style.transform = '';
    if (contentLayerRef.current) contentLayerRef.current.style.transform = '';
    if (spotlightRef.current) spotlightRef.current.style.opacity = '0';
  }, []);

  const pointerTick = useCallback(
    (now: number) => {
      const s = pointerStateRef.current;
      s.rafId = 0;

      const dt =
        s.lastTime > 0
          ? Math.min(0.05, Math.max(0.004, (now - s.lastTime) / 1000))
          : 1 / 60;
      s.lastTime = now;

      const tiltCfg = s.inside
        ? HOVER_SPRING_PRESETS.heroTiltEnter
        : HOVER_SPRING_PRESETS.heroTiltLeave;
      const activeCfg = s.inside
        ? HOVER_SPRING_PRESETS.cardPresenceEnter
        : HOVER_SPRING_PRESETS.cardPresenceLeave;
      const lightPosCfg = s.inside
        ? HOVER_SPRING_PRESETS.lightPosEnter
        : HOVER_SPRING_PRESETS.lightPosLeave;
      const sheenCfg = s.inside
        ? HOVER_SPRING_PRESETS.lightOpacityEnter
        : HOVER_SPRING_PRESETS.lightOpacityLeave;

      s.tiltX = stepSpring(s.tiltX, s.targetTiltX, dt, tiltCfg);
      s.tiltY = stepSpring(s.tiltY, s.targetTiltY, dt, tiltCfg);
      s.active = stepSpring(s.active, s.targetActive, dt, activeCfg);
      s.lightX = stepSpring(s.lightX, s.targetLightX, dt, lightPosCfg);
      s.lightY = stepSpring(s.lightY, s.targetLightY, dt, lightPosCfg);
      s.sheen = stepSpring(s.sheen, s.targetSheen, dt, sheenCfg);

      const settled =
        isSpringAtRest(s.tiltX, s.targetTiltX, tiltCfg.precision) &&
        isSpringAtRest(s.tiltY, s.targetTiltY, tiltCfg.precision) &&
        isSpringAtRest(s.active, s.targetActive, activeCfg.precision) &&
        isSpringAtRest(s.lightX, s.targetLightX, lightPosCfg.precision) &&
        isSpringAtRest(s.lightY, s.targetLightY, lightPosCfg.precision) &&
        isSpringAtRest(s.sheen, s.targetSheen, sheenCfg.precision);

      if (settled) {
        s.tiltX = { value: s.targetTiltX, velocity: 0 };
        s.tiltY = { value: s.targetTiltY, velocity: 0 };
        s.active = { value: s.targetActive, velocity: 0 };
        s.lightX = { value: s.targetLightX, velocity: 0 };
        s.lightY = { value: s.targetLightY, velocity: 0 };
        s.sheen = { value: s.targetSheen, velocity: 0 };
        s.lastTime = 0;
        if (!s.inside && s.targetActive === 0 && s.targetSheen === 0) {
          resetPointerDepthDom();
        } else {
          applyPointerDepthFrame(
            s.tiltX.value,
            s.tiltY.value,
            s.active.value,
            s.lightX.value,
            s.lightY.value,
            s.sheen.value
          );
        }
        return;
      }

      applyPointerDepthFrame(
        s.tiltX.value,
        s.tiltY.value,
        s.active.value,
        s.lightX.value,
        s.lightY.value,
        s.sheen.value
      );
      s.rafId = window.requestAnimationFrame(pointerTick);
    },
    [applyPointerDepthFrame, resetPointerDepthDom]
  );

  const schedulePointerTick = useCallback(() => {
    const s = pointerStateRef.current;
    if (!s.rafId && typeof window !== 'undefined') {
      s.rafId = window.requestAnimationFrame(pointerTick);
    }
  }, [pointerTick]);

  useEffect(() => {
    if (!pointerDepthEnabled) {
      const s = pointerStateRef.current;
      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
      s.tiltX = { value: 0, velocity: 0 };
      s.tiltY = { value: 0, velocity: 0 };
      s.active = { value: 0, velocity: 0 };
      s.lightX = { value: 0, velocity: 0 };
      s.lightY = { value: 0, velocity: 0 };
      s.sheen = { value: 0, velocity: 0 };
      s.targetTiltX = 0;
      s.targetTiltY = 0;
      s.targetActive = 0;
      s.targetLightX = 0;
      s.targetLightY = 0;
      s.targetSheen = 0;
      s.inside = false;
      s.lastTime = 0;
      setIsStageHovered(false);
      resetPointerDepthDom();
    }

    return () => {
      const s = pointerStateRef.current;
      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };
  }, [pointerDepthEnabled, resetPointerDepthDom]);

  // Subtle scrubbed vertical scroll parallax on the hero photograph as visitors scroll past
  useGSAP(
    () => {
      ensureGsapPlugins();
      const section = sectionRef.current;
      const layer = scrollParallaxRef.current;
      if (!section || !layer || shouldReduceMotion || getPrefersReducedMotion()) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        gsap.fromTo(
          layer,
          { yPercent: 0, scale: 1.04 },
          {
            yPercent: 7,
            scale: 1.09,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [shouldReduceMotion] }
  );

  // Subtle ambient 3D floating + scroll upward drift for the two companion memory plates (desktop lg+ only)
  useEffect(() => {
    if (shouldReduceMotion || getPrefersReducedMotion() || slides.length <= 1) {
      if (prevPlateRef.current) prevPlateRef.current.style.transform = '';
      if (nextPlateRef.current) nextPlateRef.current.style.transform = '';
      return;
    }

    const mq = window.matchMedia('(min-width: 1024px)');
    let isDesktop = mq.matches;
    const onMqChange = () => {
      isDesktop = mq.matches;
      if (!isDesktop) {
        if (prevPlateRef.current) prevPlateRef.current.style.transform = '';
        if (nextPlateRef.current) nextPlateRef.current.style.transform = '';
      }
    };
    mq.addEventListener('change', onMqChange);

    let rafId = 0;
    let isPageActive = !document.hidden;

    const updateScrollProgress = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const total = Math.max(1, rect.height);
      scrollProgressRef.current = Math.max(0, Math.min(1, -rect.top / total));
    };
    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });

    const floatTick = (now: number) => {
      rafId = 0;
      if (!isDesktop || !isInViewport || !isPageActive) return;

      const phaseSec = now / 1000;
      const s = pointerStateRef.current;
      const scrollProg = scrollProgressRef.current;
      const hoveredPlate = hoveredPlateRef.current;

      if (prevPlateRef.current) {
        if (hoveredPlate !== 'prev') {
          frozenPhaseRef.current.prev = phaseSec;
        }
        const p = computeHeroCompanionPose(
          'prev',
          hoveredPlate === 'prev' ? 0 : s.tiltX.value,
          hoveredPlate === 'prev' ? 0 : s.tiltY.value,
          hoveredPlate === 'prev' ? 0 : s.active.value,
          frozenPhaseRef.current.prev,
          scrollProg,
          false
        );
        prevPlateRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateX(${p.rotateX}deg) rotateY(${p.rotateY}deg) rotateZ(${p.rotateZ}deg)`;
      }

      if (nextPlateRef.current) {
        if (hoveredPlate !== 'next') {
          frozenPhaseRef.current.next = phaseSec;
        }
        const n = computeHeroCompanionPose(
          'next',
          hoveredPlate === 'next' ? 0 : s.tiltX.value,
          hoveredPlate === 'next' ? 0 : s.tiltY.value,
          hoveredPlate === 'next' ? 0 : s.active.value,
          frozenPhaseRef.current.next,
          scrollProg,
          false
        );
        nextPlateRef.current.style.transform = `translate3d(${n.x}px, ${n.y}px, ${n.z}px) rotateX(${n.rotateX}deg) rotateY(${n.rotateY}deg) rotateZ(${n.rotateZ}deg)`;
      }

      rafId = window.requestAnimationFrame(floatTick);
    };

    const start = () => {
      if (!rafId && isDesktop && isInViewport && isPageActive) {
        rafId = window.requestAnimationFrame(floatTick);
      }
    };

    const onVisibility = () => {
      isPageActive = !document.hidden;
      if (isPageActive) start();
      else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    start();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('scroll', updateScrollProgress);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shouldReduceMotion, slides.length, isInViewport]);

  const handleHeroPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pointerDepthEnabled || e.pointerType !== 'mouse') return;
      const frame = frameOuterRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

      const s = pointerStateRef.current;
      if (!s.inside) {
        // Seed spotlight at cursor entry when unlit so glow blooms smoothly in place
        if (s.sheen.value < 0.04) {
          s.lightX = { value: nx, velocity: 0 };
          s.lightY = { value: ny, velocity: 0 };
        }
        setIsStageHovered(true);
      }
      s.inside = true;
      s.targetTiltX = nx;
      s.targetTiltY = ny;
      s.targetActive = 1;
      s.targetLightX = nx;
      s.targetLightY = ny;
      s.targetSheen = 1;
      schedulePointerTick();
    },
    [pointerDepthEnabled, schedulePointerTick]
  );

  const handleHeroPointerLeave = useCallback(() => {
    const s = pointerStateRef.current;
    s.inside = false;
    s.targetTiltX = 0;
    s.targetTiltY = 0;
    s.targetActive = 0;
    s.targetLightX = s.lightX.value * 0.9;
    s.targetLightY = s.lightY.value * 0.9;
    s.targetSheen = 0;
    setIsStageHovered(false);
    schedulePointerTick();
  }, [schedulePointerTick]);

  useEffect(() => {
    if (slides.length > 0 && activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (slides.length === 0) return;
    const active = slides[activeIndex];
    if (active) {
      preloadEventAssets(active.event, 2);
    }
    if (slides.length > 1) {
      const nextSlide = slides[wrapIndex(activeIndex + 1, slides.length)];
      const prevSlide = slides[wrapIndex(activeIndex - 1, slides.length)];
      if (nextSlide) void preloadImage(nextSlide.imageUrl);
      if (prevSlide) void preloadImage(prevSlide.imageUrl);
    }
  }, [slides, activeIndex]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (manualPauseTimerRef.current !== null) {
        window.clearTimeout(manualPauseTimerRef.current);
      }
    };
  }, []);

  const scheduleManualCooldown = useCallback(() => {
    setIsManuallyPaused(true);
    if (manualPauseTimerRef.current !== null) {
      window.clearTimeout(manualPauseTimerRef.current);
    }
    manualPauseTimerRef.current = window.setTimeout(() => {
      setIsManuallyPaused(false);
    }, MANUAL_PAUSE_COOLDOWN_MS);
  }, []);

  const goToRelative = useCallback(
    (step: 1 | -1, isManual = true) => {
      if (slides.length <= 1) return;
      setDirection(step);
      setActiveIndex((prev) => wrapIndex(prev + step, slides.length));
      if (isManual) {
        scheduleManualCooldown();
      }
    },
    [slides.length, scheduleManualCooldown]
  );

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (slides.length <= 1 || targetIdx === activeIndex) return;
      setDirection(targetIdx > activeIndex ? 1 : -1);
      setActiveIndex(wrapIndex(targetIdx, slides.length));
      scheduleManualCooldown();
    },
    [slides.length, activeIndex, scheduleManualCooldown]
  );

  useEffect(() => {
    if (slides.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }
      if (!isInViewport) return;

      if (e.key === 'ArrowRight') {
        goToRelative(1, true);
      } else if (e.key === 'ArrowLeft') {
        goToRelative(-1, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slides.length, isInViewport, goToRelative]);

  const autoCycleActive =
    slides.length > 1 &&
    !shouldReduceMotion &&
    isInViewport &&
    !isHovering &&
    !isFocusWithin &&
    !isManuallyPaused;

  useEffect(() => {
    if (!autoCycleActive) return;
    const timer = window.setTimeout(() => {
      goToRelative(1, false);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [autoCycleActive, activeIndex, goToRelative]);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      const touch = e.changedTouches[0];
      touchStartRef.current = null;
      if (!start || !touch || slides.length <= 1) return;

      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;
      if (Math.abs(deltaX) > 44 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        if (deltaX < 0) goToRelative(1, true);
        else goToRelative(-1, true);
      }
    },
    [slides.length, goToRelative]
  );

  const activeSlide = slides[activeIndex] ?? slides[0];
  const prevSlide =
    slides.length > 2 ? slides[wrapIndex(activeIndex - 1, slides.length)] : null;
  const nextSlide =
    slides.length > 1 ? slides[wrapIndex(activeIndex + 1, slides.length)] : null;

  if (!activeSlide) {
    return null;
  }

  const currentEvent = activeSlide.event;
  const eventYear = getEventYear(currentEvent.date);
  const counterLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(
    slides.length
  ).padStart(2, '0')}`;

  return (
    <section
      ref={sectionRef}
      aria-label="Recent Event Gallery"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
        handleHeroPointerLeave();
      }}
      onFocus={() => setIsFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusWithin(false);
        }
      }}
      className="relative bg-[#FAF6EE] pt-20 sm:pt-24 pb-10 sm:pb-14 border-b border-[#E6DACB] overflow-x-clip"
    >
      {/* Subtle 3-Depth Ambient Light Motes behind Hero Showcase */}
      <AmbientParticlesCanvas
        accentCategory={currentEvent.category}
        tone="light"
        className="absolute inset-0 w-full h-full z-0"
      />

      <div className="archive-container relative z-10">
        {/* Framed Archival Mat Container (untransformed perspective stage) */}
        <div
          ref={frameOuterRef}
          style={{ perspective: '1450px' }}
          onPointerEnter={handleHeroPointerMove}
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={handleHeroPointerLeave}
          className="p-2 sm:p-3 bg-[#FFFDF8] rounded-[26px] sm:rounded-[32px] border border-[#E6D9C9] shadow-[0_32px_72px_-36px_rgba(36,22,16,0.22)]"
        >
          <div
            ref={stageRef}
            data-testid="cinematic-hero-stage"
            data-active-slug={currentEvent.slug}
            data-active-index={activeIndex}
            data-pointer-active={isStageHovered && pointerDepthEnabled ? 'true' : 'false'}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative w-full h-[540px] sm:h-[620px] lg:h-[min(78vh,740px)] rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#241610]"
          >
            {/* Active Photograph with Overscanned Scroll + Pointer Depth Layers */}
            <div
              ref={scrollParallaxRef}
              className="absolute inset-0 w-full h-full"
            >
              <div
                ref={photoLayerRef}
                className="absolute -inset-[3.5%] w-[107%] h-[107%]"
              >
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={activeSlide.id}
                    custom={shouldReduceMotion ? 0 : direction}
                    variants={shouldReduceMotion ? undefined : photoStageVariants}
                    initial={shouldReduceMotion ? { opacity: 0 } : 'enter'}
                    animate={shouldReduceMotion ? { opacity: 1 } : 'center'}
                    exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                    transition={shouldReduceMotion ? { duration: 0.2 } : undefined}
                    className="absolute inset-0 w-full h-full"
                  >
                    <ArchivalImage
                      src={activeSlide.imageUrl}
                      alt={activeSlide.alt}
                      loading="eager"
                      fetchPriority="high"
                      skeletonTone="dark"
                      className="w-full h-full"
                      imgClassName="object-center"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Warm Espresso Contrast Scrims */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#1A0F0A]/88 via-[#1A0F0A]/26 to-[#1A0F0A]/22 pointer-events-none z-[2]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#1A0F0A]/58 via-[#1A0F0A]/14 to-transparent pointer-events-none z-[2]"
            />

            {/* Delicate Archival Inset Frame Line (Mid-Depth Parallax Plane) */}
            <div
              ref={midFrameRef}
              aria-hidden="true"
              className="absolute inset-3.5 sm:inset-5 rounded-[14px] sm:rounded-[16px] border border-[#FAF6EE]/18 pointer-events-none z-[3]"
            />

            {/* Diffused Cursor-Following Exhibition Spotlight & Glass Sheen */}
            {pointerDepthEnabled && (
              <div
                ref={spotlightRef}
                data-testid="hero-cursor-spotlight"
                aria-hidden="true"
                style={{
                  opacity: 0,
                  backgroundImage:
                    'radial-gradient(500px circle at var(--hero-spot-x, 50%) var(--hero-spot-y, 50%), rgba(153, 203, 240, 0.16), rgba(250, 246, 238, 0.08) 38%, transparent 72%), linear-gradient(var(--hero-glare-angle, 118deg), transparent 34%, rgba(250, 246, 238, 0.06) 50%, transparent 66%)',
                }}
                className="absolute inset-0 pointer-events-none z-[4]"
              />
            )}

            {/* Floating Layered 3D Companion Memory Plates (desktop lg+, distinct translateZ depths) */}
            {(prevSlide || nextSlide) && (
              <div
                style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
                className="hidden lg:block absolute top-20 right-10 xl:right-12 w-[346px] xl:w-[392px] h-[272px] xl:h-[304px] z-[15] pointer-events-none"
              >
                {prevSlide && (
                  <button
                    ref={prevPlateRef}
                    type="button"
                    data-testid="hero-depth-plate-prev"
                    onMouseEnter={() => {
                      hoveredPlateRef.current = 'prev';
                    }}
                    onMouseLeave={() => {
                      if (hoveredPlateRef.current === 'prev') hoveredPlateRef.current = null;
                    }}
                    onClick={() => goToRelative(-1, true)}
                    aria-label={`View previous memory: ${prevSlide.event.title}`}
                    className="pointer-events-auto group/plate absolute top-0 left-0 w-[166px] xl:w-[186px] p-1.5 rounded-[14px] bg-[#FFFDF8]/92 border border-[#FAF6EE]/45 shadow-[0_22px_46px_-18px_rgba(15,8,5,0.62)] hover:border-[#75B6E2] transition-colors duration-300 cursor-pointer text-left"
                  >
                    <div className="relative aspect-[4/3] w-full rounded-[9px] overflow-hidden bg-[#241610]">
                      <img
                        src={prevSlide.imageUrl}
                        alt={prevSlide.event.title}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover/plate:scale-105 transition-transform duration-500 ease-out"
                      />
                    </div>
                    <div className="px-1.5 pt-1.5 pb-0.5 flex items-center justify-between gap-2">
                      <span className="truncate font-serif text-[13px] text-[#241610] leading-tight">
                        {prevSlide.event.title}
                      </span>
                      <span className="font-mono text-[9px] text-[#846A5A] tabular-nums shrink-0">
                        {getEventYear(prevSlide.event.date)}
                      </span>
                    </div>
                  </button>
                )}

                {nextSlide && (
                  <button
                    ref={nextPlateRef}
                    type="button"
                    data-testid="hero-depth-plate-next"
                    onMouseEnter={() => {
                      hoveredPlateRef.current = 'next';
                    }}
                    onMouseLeave={() => {
                      if (hoveredPlateRef.current === 'next') hoveredPlateRef.current = null;
                    }}
                    onClick={() => goToRelative(1, true)}
                    aria-label={`View next memory: ${nextSlide.event.title}`}
                    className="pointer-events-auto group/plate absolute bottom-0 right-0 w-[192px] xl:w-[214px] p-1.5 rounded-[15px] bg-[#FFFDF8]/96 border border-[#FAF6EE]/65 shadow-[0_30px_60px_-20px_rgba(15,8,5,0.72),0_0_0_1px_rgba(117,182,226,0.18)] hover:border-[#75B6E2] transition-colors duration-300 cursor-pointer text-left"
                  >
                    <div className="relative aspect-[16/10] w-full rounded-[10px] overflow-hidden bg-[#241610]">
                      <img
                        src={nextSlide.imageUrl}
                        alt={nextSlide.event.title}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover/plate:scale-105 transition-transform duration-500 ease-out"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full liquid-glass-dark font-mono text-[9px] uppercase tracking-[0.12em] text-[#FAF6EE]">
                        Up next
                      </span>
                    </div>
                    <div className="px-1.5 pt-1.5 pb-0.5 flex items-center justify-between gap-2">
                      <span className="truncate font-serif text-sm text-[#241610] leading-tight">
                        {nextSlide.event.title}
                      </span>
                      <span className="font-mono text-[9px] text-[#3B85B8] tabular-nums shrink-0">
                        {getEventYear(nextSlide.event.date)}
                      </span>
                    </div>
                  </button>
                )}
              </div>
            )}

            {/* Foreground Metadata & Controls (Foreground Depth Plane) */}
            <div
              ref={contentLayerRef}
              className="relative z-10 h-full px-6 sm:px-10 lg:px-12 py-6 sm:py-9 flex flex-col justify-between"
            >
              {/* Top Pill Badges */}
              <div className="flex items-center justify-between gap-3">
                <span className="liquid-glass-dark inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#FAF6EE]">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#75B6E2]"
                  />
                  <span>Featured Event</span>
                </span>

                <div className="flex items-center gap-2">
                  {slides.length > 1 && (
                    <span
                      data-testid="hero-slide-counter"
                      aria-live="polite"
                      className="liquid-glass-dark px-3.5 py-1.5 rounded-full font-mono text-[11px] tabular-nums text-[#FAF6EE] tracking-[0.12em]"
                    >
                      {counterLabel}
                    </span>
                  )}
                  {eventYear && (
                    <span className="hidden sm:inline-flex liquid-glass-dark px-3.5 py-1.5 rounded-full font-mono text-[11px] tabular-nums text-[#DFD1C0]">
                      {eventYear}
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Title, Metadata, Controls & Segmented Progress Bar */}
              <div className="space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-8">
                  <div className="max-w-2xl min-h-[96px] sm:min-h-[124px] flex flex-col justify-end">
                    <AnimatePresence mode="wait" custom={direction} initial={false}>
                      <motion.div
                        key={activeSlide.id}
                        custom={direction}
                        variants={shouldReduceMotion ? undefined : metadataVariants}
                        initial={shouldReduceMotion ? { opacity: 0 } : 'enter'}
                        animate={shouldReduceMotion ? { opacity: 1 } : 'center'}
                        exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                        transition={shouldReduceMotion ? { duration: 0.16 } : undefined}
                      >
                        <h1 className="font-serif text-[clamp(2.2rem,4.8vw,4.25rem)] font-normal leading-[1.03] tracking-[-0.01em] text-[#FAF6EE]">
                          {currentEvent.title}
                        </h1>

                        <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs sm:text-[13px] text-[#DFD1C0] tabular-nums">
                          <span>{formatEditorialDate(currentEvent.date)}</span>
                          {currentEvent.venue && (
                            <>
                              <span aria-hidden="true" className="text-[#FAF6EE]/40">
                                ·
                              </span>
                              <span>{currentEvent.venue}</span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[#FAF6EE]/40">
                            ·
                          </span>
                          <span className="text-[#75B6E2]">{currentEvent.category}</span>
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Gallery Prev/Next + Open Event CTA Pill with Magnetic Pull */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {slides.length > 1 && (
                      <div
                        className="inline-flex items-center gap-2"
                        role="group"
                        aria-label="Gallery navigation controls"
                      >
                        <Magnet maxShift={5} radius={76}>
                          <button
                            type="button"
                            onClick={() => goToRelative(-1, true)}
                            aria-label="Previous event photograph"
                            className="liquid-glass-dark inline-flex items-center justify-center w-11 h-11 rounded-full text-[#FAF6EE] hover:border-[#75B6E2] hover:text-[#75B6E2] active:scale-95 transition-colors duration-200 cursor-pointer"
                          >
                            <ChevronLeft className="w-4.5 h-4.5" aria-hidden="true" />
                          </button>
                        </Magnet>
                        <Magnet maxShift={5} radius={76}>
                          <button
                            type="button"
                            onClick={() => goToRelative(1, true)}
                            aria-label="Next event photograph"
                            className="liquid-glass-dark inline-flex items-center justify-center w-11 h-11 rounded-full text-[#FAF6EE] hover:border-[#75B6E2] hover:text-[#75B6E2] active:scale-95 transition-colors duration-200 cursor-pointer"
                          >
                            <ChevronRight className="w-4.5 h-4.5" aria-hidden="true" />
                          </button>
                        </Magnet>
                      </div>
                    )}

                    <Magnet maxShift={5} radius={110}>
                      <button
                        type="button"
                        onPointerEnter={() => preloadEventAssets(currentEvent, 3)}
                        onFocus={() => preloadEventAssets(currentEvent, 3)}
                        onClick={() => onOpenEvent(currentEvent)}
                        className="group/btn inline-flex items-center gap-3.5 pl-6 pr-2 py-2 rounded-full bg-[#FAF6EE] text-[#241610] text-sm font-medium hover:bg-[#FFFDF8] active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap shadow-[0_12px_28px_-14px_rgba(15,8,5,0.5)]"
                      >
                        <span>Open Event</span>
                        <span className="w-9 h-9 rounded-full bg-[#241610] text-[#FAF6EE] group-hover/btn:bg-[#3B85B8] inline-flex items-center justify-center transition-colors duration-200">
                          <ArrowRight
                            className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </Magnet>
                  </div>
                </div>

                {/* Segmented Progress Bar */}
                {slides.length > 1 && (
                  <div
                    data-testid="hero-progress-bar"
                    className="grid gap-1.5 sm:gap-2"
                    style={{
                      gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))`,
                    }}
                    role="tablist"
                    aria-label="Recent event photographs"
                  >
                    {slides.map((slide, idx) => {
                      const isActive = idx === activeIndex;
                      const isPast = idx < activeIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`View ${slide.event.title} (${String(
                            idx + 1
                          ).padStart(2, '0')} of ${String(slides.length).padStart(2, '0')})`}
                          onClick={() => goToIndex(idx)}
                          className="group/seg relative py-2 cursor-pointer focus:outline-none"
                        >
                          <span className="relative block w-full h-[2px] rounded-full bg-[#FAF6EE]/25 group-hover/seg:bg-[#FAF6EE]/50 overflow-hidden transition-colors">
                            {isPast && (
                              <span className="absolute inset-0 bg-[#FAF6EE]/80" />
                            )}
                            {isActive && (
                              <motion.span
                                key={`progress-${slide.id}-${autoCycleActive ? 'play' : 'pause'}`}
                                initial={{ scaleX: autoCycleActive ? 0 : 1 }}
                                animate={{ scaleX: 1 }}
                                transition={
                                  autoCycleActive
                                    ? {
                                        duration: AUTO_ADVANCE_MS / 1000,
                                        ease: 'linear',
                                      }
                                    : { duration: 0.32, ease: EASE_EDITORIAL }
                                }
                                style={{ transformOrigin: '0% 50%' }}
                                className="absolute inset-0 bg-[#75B6E2]"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

