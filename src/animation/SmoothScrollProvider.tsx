import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Lenis from 'lenis';
import {
  ScrollTrigger,
  ensureGsapPlugins,
  getLenisOptions,
  getPrefersReducedMotion,
  gsap,
} from './gsapConfig';

interface SmoothScrollContextValue {
  isActive: boolean;
  scrollTo: (
    target: number | string | HTMLElement,
    options?: { immediate?: boolean; offset?: number }
  ) => void;
  stop: () => void;
  start: () => void;
  refreshScrollTriggers: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  isActive: false,
  scrollTo: (target, options) => {
    if (typeof window === 'undefined') return;
    if (typeof target === 'number') {
      window.scrollTo({
        top: target,
        behavior: options?.immediate ? 'auto' : 'smooth',
      });
    } else if (typeof target === 'string') {
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: options?.immediate ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: options?.immediate ? 'auto' : 'smooth' });
    }
  },
  stop: () => {},
  start: () => {},
  refreshScrollTriggers: () => {},
});

interface SmoothScrollProviderProps {
  children: ReactNode;
  disabled?: boolean;
  modalOpen?: boolean;
}

/**
 * Manages a single application-wide Lenis instance synchronized with GSAP's ticker
 * and ScrollTrigger, following Lenis's official GSAP integration pattern with zero
 * competing requestAnimationFrame loops.
 */
export function SmoothScrollProvider({
  children,
  disabled = false,
  modalOpen = false,
}: SmoothScrollProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => getPrefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    ensureGsapPlugins();

    if (disabled || reducedMotion || typeof window === 'undefined') {
      document.documentElement.removeAttribute('data-lenis-active');
      setIsActive(false);
      return;
    }

    const lenis = new Lenis(getLenisOptions());
    lenisRef.current = lenis;
    document.documentElement.setAttribute('data-lenis-active', 'true');
    setIsActive(true);

    // Official Lenis + GSAP ScrollTrigger synchronization
    lenis.on('scroll', ScrollTrigger.update);

    const onGsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onGsapTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onGsapTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.removeAttribute('data-lenis-active');
      setIsActive(false);
    };
  }, [disabled, reducedMotion]);

  // Pause smooth scrolling cleanly while a full-screen modal (e.g. MediaViewerModal) is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (modalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [modalOpen]);

  const scrollTo = useCallback(
    (
      target: number | string | HTMLElement,
      options?: { immediate?: boolean; offset?: number }
    ) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, {
          immediate: options?.immediate ?? false,
          offset: options?.offset ?? 0,
        });
        return;
      }

      if (typeof window === 'undefined') return;
      if (typeof target === 'number') {
        window.scrollTo({
          top: target,
          behavior: options?.immediate || reducedMotion ? 'auto' : 'smooth',
        });
      } else if (typeof target === 'string') {
        const el = document.querySelector(target);
        if (el) {
          el.scrollIntoView({
            behavior: options?.immediate || reducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }
      } else {
        target.scrollIntoView({
          behavior: options?.immediate || reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [reducedMotion]
  );

  const stop = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const refreshScrollTriggers = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  const value = useMemo<SmoothScrollContextValue>(
    () => ({
      isActive,
      scrollTo,
      stop,
      start,
      refreshScrollTriggers,
    }),
    [isActive, scrollTo, stop, start, refreshScrollTriggers]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  return useContext(SmoothScrollContext);
}
