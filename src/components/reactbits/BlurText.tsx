import { useEffect, useMemo, useRef } from 'react';
import {
  GSAP_DURATION,
  GSAP_EASE,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
  splitBlurTextSegments,
} from '../../animation/gsapConfig';

interface BlurTextProps {
  text: string;
  accentWord?: string;
  accentClassName?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  triggerOnScroll?: boolean;
  delay?: number;
}

/**
 * Editorial word-by-word heading reveal powered by GSAP + ScrollTrigger.
 * Strictly animates GPU-composited `transform` and `opacity` (zero costly `filter: blur`
 * layer rasterization) so route changes and scrolling stay buttery smooth.
 */
export function BlurText({
  text,
  accentWord,
  accentClassName = 'italic text-[#4A7497]',
  as = 'h2',
  className = '',
  triggerOnScroll = true,
  delay = 0,
}: BlurTextProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const tokens = useMemo(
    () => splitBlurTextSegments(text, accentWord),
    [text, accentWord]
  );

  useEffect(() => {
    ensureGsapPlugins();
    const el = containerRef.current;
    if (!el || getPrefersReducedMotion()) return;

    const words = el.querySelectorAll<HTMLElement>('[data-blur-word]');
    if (words.length === 0) return;

    const ctx = gsap.context(() => {
      const animateIn = () => {
        gsap.fromTo(
          words,
          {
            opacity: 0,
            y: 12,
          },
          {
            opacity: 1,
            y: 0,
            duration: GSAP_DURATION.reveal,
            delay,
            stagger: 0.045,
            ease: GSAP_EASE.editorial,
            clearProps: 'transform,opacity',
          }
        );
      };

      if (!triggerOnScroll) {
        animateIn();
        return;
      }

      gsap.set(words, { opacity: 0, y: 12 });
      gsap.to(words, {
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
          onEnter: animateIn,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [text, accentWord, triggerOnScroll, delay]);

  const Tag = as;

  return (
    <Tag ref={containerRef} className={className}>
      {tokens.map((token, idx) => (
        <span
          key={token.key}
          data-blur-word
          className={`inline-block ${token.isAccent ? accentClassName : ''}`}
        >
          {token.text}
          {idx < tokens.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}
