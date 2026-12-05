import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from 'motion/react';
import type { ArchiveEvent } from '../types/archive';
import { formatEditorialDate } from '../utils/archiveLogic';
import { ArchivalImage } from './ArchivalImage';
import { getPrefersReducedMotion, gsap } from '../animation/gsapConfig';

interface ArchiveDepthCorridorProps {
  events: ArchiveEvent[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A pinned, reversible sequence of real event prints, with a horizontal touch-first fallback. */
export function ArchiveDepthCorridor({ events }: ArchiveDepthCorridorProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardsRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useGSAP(
    () => {
      const section = sectionRef.current;
      const cards = cardsRef.current.slice(0, events.length);
      if (!section || cards.length < 2 || prefersReducedMotion || getPrefersReducedMotion()) return;

      const media = gsap.matchMedia();
      media.add('(min-width: 768px)', () => {
        const playhead = { value: 0 };
        const render = (progress: number) => {
          const position = progress * (cards.length - 1);
          cards.forEach((card, index) => {
            if (!card) return;
            const distance = index - position;
            const spread = Math.abs(distance);
            const side = index % 2 === 0 ? -1 : 1;
            const x = side * clamp(spread, 0, 1.3) * 18;
            const y = (distance < 0 ? 1 : -1) * clamp(spread, 0, 1.4) * 8;
            const z = -spread * 520;
            const rotateY = -side * clamp(distance, -1.2, 1.2) * 25;
            const rotateZ = side * clamp(spread, 0, 1.2) * -3.5;
            const scale = Math.max(0.68, 1 - spread * 0.105);
            const opacity = clamp(1 - spread * 0.4, 0, 1);
            const inFocus = spread < 0.62;

            card.style.transform = `translate3d(calc(-50% + ${x}vw), calc(-50% + ${y}vh), ${z}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`;
            card.style.opacity = String(opacity);
            card.style.zIndex = String(100 - Math.round(spread * 12));
            card.style.pointerEvents = inFocus ? 'auto' : 'none';
            card.tabIndex = Math.round(position) === index ? 0 : -1;
          });

          if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
          const nextActive = Math.round(position);
          if (nextActive !== activeIndexRef.current) {
            activeIndexRef.current = nextActive;
            setActiveIndex(nextActive);
          }
        };

        render(0);
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(1, cards.length - 1) * window.innerHeight * 0.88}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (trigger) => render(trigger.progress),
          },
        });
        timeline.to(playhead, { value: 1, duration: 1, ease: 'none', onUpdate: () => render(playhead.value) });
        return () => timeline.scrollTrigger?.kill();
      });

      return () => media.revert();
    },
    { scope: sectionRef, dependencies: [events, prefersReducedMotion] }
  );

  if (events.length === 0) return null;
  const activeEvent = events[activeIndex] ?? events[0];

  return (
    <section
      ref={sectionRef}
      className={`archive-corridor${prefersReducedMotion ? ' is-reduced' : ''}`}
      aria-labelledby="archive-corridor-title"
      data-testid="archive-depth-corridor"
    >
      <div className="archive-corridor__desktop">
        <div className="archive-corridor__heading">
          <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.16em] text-[#75B6E2]">
            Archive sequence · {String(events.length).padStart(2, '0')} frames
          </span>
          <h2 id="archive-corridor-title" className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[0.98]">
            Through the <em className="text-[#99CBF0]">archive</em>
          </h2>
        </div>

        <div className="archive-corridor__scene" aria-label="Scroll through event photographs">
          {events.map((event, index) => (
            <a
              key={event.id}
              href={`#/event/${event.slug}`}
              ref={(node) => { cardsRef.current[index] = node; }}
              className="archive-corridor__print"
              aria-label={`Open ${event.title}, ${formatEditorialDate(event.date)}`}
              aria-hidden={index !== activeIndex}
              tabIndex={index === activeIndex ? 0 : -1}
              data-corridor-card
              data-memory-cursor
              data-cursor-label="OPEN MEMORY"
            >
              <span className="archive-corridor__print-surface">
                <span className="archive-corridor__mat">
                  <ArchivalImage
                    src={event.coverImageUrl}
                    alt={event.title}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    skeletonTone="light"
                    className="archive-corridor__image"
                    imgClassName="object-cover"
                  />
                  <span className="archive-corridor__print-number" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </span>
              </span>
            </a>
          ))}
        </div>

        <div className="archive-corridor__footer" aria-live="polite">
          <div className="archive-corridor__caption">
            <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.13em] text-[#99CBF0]">
              {formatEditorialDate(activeEvent.date)} · {activeEvent.venue}
            </span>
            <span className="font-serif text-2xl sm:text-4xl leading-tight">{activeEvent.title}</span>
          </div>
          <div className="archive-corridor__progress" aria-label={`Frame ${activeIndex + 1} of ${events.length}`}>
            <span ref={progressRef} />
          </div>
          <span className="font-mono text-xs tabular-nums text-[#99CBF0]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(events.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="archive-corridor__mobile" aria-label="Browse event photographs">
        <div className="archive-corridor__mobile-heading">
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#3B85B8]">A walk through the collection</span>
          <h2 className="font-serif text-4xl leading-none">Through the <em>archive</em></h2>
        </div>
        <div className="archive-corridor__mobile-list">
          {events.map((event, index) => (
            <a key={event.id} href={`#/event/${event.slug}`} className="archive-corridor__mobile-card" data-memory-cursor data-cursor-label="OPEN MEMORY">
              <span className="archive-corridor__mobile-photo">
                <ArchivalImage
                  src={event.coverImageUrl}
                  alt={event.title}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  skeletonTone="light"
                  className="w-full h-full"
                  imgClassName="object-cover"
                />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#3B85B8]">
                {formatEditorialDate(event.date)} · {event.category}
              </span>
              <span className="font-serif text-2xl text-[#241610]">{event.title}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
