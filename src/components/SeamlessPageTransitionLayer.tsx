import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ensureGsapPlugins, gsap } from '../animation/gsapConfig';
import {
  computeSeamlessTransitionMotion,
  type SeamlessDirection,
} from '../utils/pageTransition';

export interface SeamlessTransitionHandle {
  /**
   * Capture a lightweight viewport-pruned snapshot of the outgoing route stage at its
   * exact current scroll position and glide it gently behind the incoming page while
   * a sunlit glass prism edge sweeps right along the reveal boundary.
   * Pure GPU-composited (transform + opacity only), zero loading screen, never blocks clicks.
   */
  triggerOutgoingSnapshot: (
    stageEl: HTMLElement | null,
    scrollY: number,
    direction: SeamlessDirection
  ) => void;
  /** Immediately cancel and clean up any in-flight outgoing snapshot. */
  clear: () => void;
}

/**
 * Strip IDs, test IDs, interactive focusability, canvases, and floating rails from the
 * inert outgoing DOM clone so it stays lightweight and never collides with the live page.
 */
function sanitizeGhostClone(clone: HTMLElement): void {
  clone.removeAttribute('id');
  clone.removeAttribute('data-testid');
  clone.removeAttribute('data-route-view');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');

  clone
    .querySelectorAll(
      'nav[aria-label="Homepage chapters"], [data-ghost-ignore="true"], canvas'
    )
    .forEach((node) => node.remove());

  clone.querySelectorAll('[id]').forEach((node) => {
    node.removeAttribute('id');
  });
  clone.querySelectorAll('[data-testid]').forEach((node) => {
    node.removeAttribute('data-testid');
  });
  clone.querySelectorAll('video, audio').forEach((node) => {
    if (node instanceof HTMLMediaElement) {
      node.pause();
      node.muted = true;
    }
  });
}

/**
 * Build a viewport-pruned clone of `stageEl` so offscreen sections (e.g. heavy below-the-fold
 * scroll tracks) are replaced with lightweight height-preserving spacers instead of duplicating
 * thousands of pixels of offscreen DOM/images.
 */
function createViewportPrunedClone(stageEl: HTMLElement): HTMLElement {
  const viewRoot = stageEl.firstElementChild as HTMLElement | null;
  if (!viewRoot || viewRoot.children.length <= 1) {
    const fallbackClone = stageEl.cloneNode(true) as HTMLElement;
    sanitizeGhostClone(fallbackClone);
    return fallbackClone;
  }

  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const margin = 200;

  const stageShell = document.createElement('div');
  stageShell.className = stageEl.className;

  const rootShell = document.createElement(viewRoot.tagName.toLowerCase());
  rootShell.className = viewRoot.className;

  Array.from(viewRoot.children).forEach((child) => {
    if (!(child instanceof HTMLElement)) return;
    const rect = child.getBoundingClientRect();
    const intersectsViewport = rect.bottom >= -margin && rect.top <= vh + margin;

    if (intersectsViewport) {
      const clonedChild = child.cloneNode(true) as HTMLElement;
      sanitizeGhostClone(clonedChild);
      rootShell.appendChild(clonedChild);
    } else if (rect.height > 0) {
      const spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = `${Math.round(rect.height)}px`;
      spacer.style.width = '100%';
      rootShell.appendChild(spacer);
    }
  });

  stageShell.appendChild(rootShell);
  return stageShell;
}

export const SeamlessPageTransitionLayer = forwardRef<SeamlessTransitionHandle>(
  function SeamlessPageTransitionLayer(_props, ref) {
    const [active, setActive] = useState(false);
    const ghostSlotRef = useRef<HTMLDivElement | null>(null);
    const mistVeilRef = useRef<HTMLDivElement | null>(null);
    const ribbonRef = useRef<HTMLDivElement | null>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const cleanupGhost = () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
      if (ghostSlotRef.current) {
        ghostSlotRef.current.innerHTML = '';
        gsap.set(ghostSlotRef.current, { clearProps: 'all' });
      }
      if (mistVeilRef.current) {
        gsap.set(mistVeilRef.current, { opacity: 0 });
      }
      if (ribbonRef.current) {
        gsap.set(ribbonRef.current, { opacity: 0, clearProps: 'transform' });
      }
      setActive(false);
    };

    useImperativeHandle(ref, () => ({
      clear: cleanupGhost,
      triggerOutgoingSnapshot: (stageEl, scrollY, direction) => {
        ensureGsapPlugins();
        cleanupGhost();

        const ghostSlot = ghostSlotRef.current;
        const mistVeil = mistVeilRef.current;
        const ribbon = ribbonRef.current;
        if (!stageEl || !ghostSlot || !mistVeil || !ribbon) return;

        const motion = computeSeamlessTransitionMotion(direction, false);

        const viewportFrame = document.createElement('div');
        viewportFrame.className = 'seamless-ghost-clone w-full overflow-hidden archive-page-canvas';
        viewportFrame.style.height = '100vh';

        const scrollOffsetWrap = document.createElement('div');
        scrollOffsetWrap.style.transform = `translate3d(0, ${-Math.max(0, scrollY)}px, 0)`;

        const clone = createViewportPrunedClone(stageEl);
        clone.style.transform = 'none';
        clone.style.opacity = '1';
        clone.style.clipPath = 'none';

        scrollOffsetWrap.appendChild(clone);
        viewportFrame.appendChild(scrollOffsetWrap);
        ghostSlot.appendChild(viewportFrame);

        setActive(true);

        gsap.set(ghostSlot, {
          x: '0vw',
          scale: 1,
          opacity: 1,
          transformOrigin: direction > 0 ? '24% 48%' : '76% 48%',
          force3D: true,
        });

        gsap.set(mistVeil, { opacity: 0 });

        // Align the sunlit prism edge glint cleanly with the moving clip-path boundary
        gsap.set(ribbon, {
          x: direction > 0 ? '96vw' : '-18vw',
          opacity: 0,
          force3D: true,
        });

        const tl = gsap.timeline({
          onComplete: () => {
            cleanupGhost();
          },
        });
        timelineRef.current = tl;

        // 1. Outgoing page glides smoothly behind the incoming page in depth
        tl.to(
          ghostSlot,
          {
            x: `${motion.exitXvw}vw`,
            scale: motion.exitScale,
            opacity: motion.exitEndOpacity,
            duration: motion.exitDurationSec,
            ease: 'power3.inOut',
            force3D: true,
          },
          0
        );

        // 2. Whisper-soft sunlit mist veil gently yields outgoing focus (never dark)
        tl.to(
          mistVeil,
          {
            opacity: 0.24,
            duration: motion.exitDurationSec * 0.85,
            ease: 'power2.out',
          },
          0
        );

        // 3. Delicate sunlit glass prism edge rides seamlessly along the reveal seam
        tl.to(
          ribbon,
          {
            opacity: 1,
            duration: motion.ribbonDurationSec * 0.16,
            ease: 'power2.out',
          },
          0
        );
        tl.to(
          ribbon,
          {
            x: direction > 0 ? '-18vw' : '96vw',
            duration: motion.ribbonDurationSec,
            ease: 'power3.inOut',
            force3D: true,
          },
          0
        );
        tl.to(
          ribbon,
          {
            opacity: 0,
            duration: motion.ribbonDurationSec * 0.24,
            ease: 'power2.in',
          },
          motion.ribbonDurationSec * 0.74
        );
      },
    }));

    return (
      <>
        {/* Outgoing Page Snapshot — sits cleanly BEHIND live incoming <main z-[10]> */}
        <div
          data-testid="seamless-page-transition"
          data-transition-state={active ? 'transitioning' : 'idle'}
          aria-hidden="true"
          className="fixed inset-0 z-[1] pointer-events-none overflow-hidden"
        >
          <div
            ref={ghostSlotRef}
            className="fixed inset-0 pointer-events-none will-change-transform"
          />
          <div
            ref={mistVeilRef}
            className="fixed inset-0 pointer-events-none opacity-0 bg-[#EFEAE2]"
          />
        </div>

        {/* Sunlit Glass Prism Edge Glint — rides right along the reveal seam above <main>, below Header */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[30] pointer-events-none overflow-hidden"
        >
          <div
            ref={ribbonRef}
            className="archive-glass-refraction-sweep fixed top-0 bottom-0 left-0 w-[18vw] min-w-[140px] max-w-[260px] pointer-events-none opacity-0 will-change-transform"
          />
        </div>
      </>
    );
  }
);
