import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MotionConfig } from 'motion/react';
import { useGSAP } from '@gsap/react';
import {
  ScrollTrigger,
  ensureGsapPlugins,
  getPrefersReducedMotion,
  gsap,
} from './animation/gsapConfig';
import {
  SmoothScrollProvider,
  useSmoothScroll,
} from './animation/SmoothScrollProvider';
import { archiveRepository } from './services/archiveRepository';
import type {
  ArchiveEvent,
  CuratedCollection,
  EventFormValues,
  MediaItem,
  PublicRoute,
  PublishStatus,
} from './types/archive';
import {
  getPublishedEvents,
  parseHashRoute,
  serializeHashRoute,
} from './utils/archiveLogic';
import type { RectBox } from './utils/motion';
import {
  computeSeamlessTransitionMotion,
  getSeamlessDirection,
  shouldRunSeamlessTransition,
  type SeamlessDirection,
} from './utils/pageTransition';
import { AdminDashboard } from './components/AdminDashboard';
import { ArchiveSkeleton } from './components/ArchiveSkeleton';
import { EventDetailView } from './components/EventDetailView';
import { ExploreView } from './components/ExploreView';
import { HomeView } from './components/HomeView';
import { MediaViewerModal } from './components/MediaViewerModal';
import { OurStoryView } from './components/OurStoryView';
import {
  SeamlessPageTransitionLayer,
  type SeamlessTransitionHandle,
} from './components/SeamlessPageTransitionLayer';
import { PublicFooter } from './components/PublicFooter';
import { PublicHeader } from './components/PublicHeader';

interface MediaViewerState {
  items: MediaItem[];
  index: number;
  initialIndex: number;
  eventTitle: string;
  sourceRect?: RectBox;
}

interface AppContentProps {
  route: PublicRoute;
  setRoute: (next: PublicRoute) => void;
  viewer: MediaViewerState | null;
  setViewer: React.Dispatch<React.SetStateAction<MediaViewerState | null>>;
}

function AppContent({ route, setRoute, viewer, setViewer }: AppContentProps) {
  const { scrollTo, refreshScrollTriggers } = useSmoothScroll();
  const [events, setEvents] = useState<ArchiveEvent[]>([]);
  const [collections, setCollections] = useState<CuratedCollection[]>([]);
  const [loading, setLoading] = useState(true);

  const currentRouteRef = useRef<PublicRoute>(route);
  const scrollHistoryRef = useRef<Map<string, number>>(new Map());
  const routeStageRef = useRef<HTMLDivElement | null>(null);
  const seamlessLayerRef = useRef<SeamlessTransitionHandle | null>(null);
  const transitionDirectionRef = useRef<SeamlessDirection>(1);
  const shouldAnimateStageRef = useRef(false);
  const hasMountedRouteRef = useRef(false);

  useEffect(() => {
    currentRouteRef.current = route;
  }, [route]);

  const publishedEvents = useMemo(() => getPublishedEvents(events), [events]);

  const loadArchive = useCallback(async () => {
    const [loadedEvents, loadedCollections] = await Promise.all([
      archiveRepository.listEvents(),
      archiveRepository.listCollections(),
    ]);
    setEvents(loadedEvents);
    setCollections(loadedCollections);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadArchive();
  }, [loadArchive]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      const prev = currentRouteRef.current;
      const prevHash = serializeHashRoute(prev);
      const nextHash = serializeHashRoute(next);
      if (prev.view === next.view && prevHash === nextHash) {
        return;
      }

      const currentScrollY = window.scrollY;
      scrollHistoryRef.current.set(prevHash, currentScrollY);
      const dir = getSeamlessDirection(prev, next);
      transitionDirectionRef.current = dir;

      const animate = shouldRunSeamlessTransition(
        prev,
        next,
        getPrefersReducedMotion()
      );
      shouldAnimateStageRef.current = animate;
      if (animate) {
        seamlessLayerRef.current?.triggerOutgoingSnapshot(
          routeStageRef.current,
          currentScrollY,
          dir
        );
      } else {
        seamlessLayerRef.current?.clear();
      }

      currentRouteRef.current = next;
      setRoute(next);

      const shouldRestoreScroll =
        prev.view === 'event' && (next.view === 'home' || next.view === 'explore');
      const savedY = shouldRestoreScroll
        ? (scrollHistoryRef.current.get(nextHash) ?? 0)
        : 0;
      window.requestAnimationFrame(() => {
        scrollTo(savedY, { immediate: true });
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [setRoute, scrollTo]);

  const routeKey =
    route.view === 'event'
      ? `event-${route.slug}`
      : route.view === 'explore'
        ? `explore-${route.collectionId ?? 'all'}`
        : route.view === 'story'
          ? 'story'
          : route.view === 'admin'
            ? 'admin'
            : 'home';

  useGSAP(
    () => {
      if (loading) return;
      ensureGsapPlugins();
      const stage = routeStageRef.current;

      if (!hasMountedRouteRef.current) {
        hasMountedRouteRef.current = true;
        refreshScrollTriggers();
        return;
      }

      const reduced = getPrefersReducedMotion();
      if (!stage || reduced || !shouldAnimateStageRef.current) {
        shouldAnimateStageRef.current = false;
        refreshScrollTriggers();
        return;
      }

      shouldAnimateStageRef.current = false;
      const cfg = computeSeamlessTransitionMotion(
        transitionDirectionRef.current,
        false
      );

      gsap.killTweensOf(stage);
      stage.setAttribute('data-stage-transitioning', 'true');
      gsap.fromTo(
        stage,
        {
          x: `${cfg.enterFromXvw}vw`,
          scale: cfg.enterFromScale,
          clipPath: cfg.enterFromClipPath,
          transformOrigin: cfg.direction > 0 ? '82% 48%' : '18% 48%',
          force3D: true,
        },
        {
          x: '0vw',
          scale: 1,
          clipPath: cfg.enterToClipPath,
          duration: cfg.enterDurationSec,
          ease: 'power3.inOut',
          clearProps: 'transform,clipPath,transformOrigin',
          onComplete: () => {
            stage.removeAttribute('data-stage-transitioning');
            refreshScrollTriggers();
            ScrollTrigger.refresh();
          },
        }
      );
    },
    { dependencies: [routeKey, loading] }
  );

  const navigate = useCallback(
    (nextRoute: PublicRoute, sectionId?: string) => {
      const prev = currentRouteRef.current;
      const prevHash = serializeHashRoute(prev);
      const nextHash = serializeHashRoute(nextRoute);

      if (prevHash === nextHash) {
        if (sectionId) {
          const el = document.getElementById(sectionId);
          if (el) {
            scrollTo(el, { offset: -72 });
            return;
          }
        }
        scrollTo(0, { immediate: false });
        return;
      }

      const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
      scrollHistoryRef.current.set(prevHash, currentScrollY);

      const dir = getSeamlessDirection(prev, nextRoute);
      transitionDirectionRef.current = dir;

      const animate = shouldRunSeamlessTransition(
        prev,
        nextRoute,
        getPrefersReducedMotion()
      );
      shouldAnimateStageRef.current = animate;

      if (animate) {
        seamlessLayerRef.current?.triggerOutgoingSnapshot(
          routeStageRef.current,
          currentScrollY,
          dir
        );
      } else {
        seamlessLayerRef.current?.clear();
      }

      currentRouteRef.current = nextRoute;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      setRoute(nextRoute);

      if (sectionId) {
        window.setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            scrollTo(el, { offset: -72 });
          }
        }, 120);
      } else {
        scrollTo(0, { immediate: true });
      }
    },
    [setRoute, scrollTo]
  );

  const totalMediaPlates = useMemo(
    () => publishedEvents.reduce((sum, evt) => sum + evt.media.length, 0),
    [publishedEvents]
  );

  const activeEvent = useMemo(() => {
    if (route.view !== 'event') return undefined;
    return publishedEvents.find((e) => e.slug === route.slug);
  }, [route, publishedEvents]);

  const relatedEvents = useMemo(() => {
    if (!activeEvent) return [];
    return publishedEvents.filter((e) => e.id !== activeEvent.id).slice(0, 3);
  }, [activeEvent, publishedEvents]);

  const handleCreateEvent = async (values: EventFormValues) => {
    const created = await archiveRepository.createEvent(values);
    setEvents(await archiveRepository.listEvents());
    return created;
  };

  const handleUpdateEvent = async (eventId: string, values: EventFormValues) => {
    const updated = await archiveRepository.updateEvent(eventId, values);
    setEvents(await archiveRepository.listEvents());
    return updated;
  };

  const handleSetPublishStatus = async (eventId: string, status: PublishStatus) => {
    await archiveRepository.setPublishStatus(eventId, status);
    setEvents(await archiveRepository.listEvents());
  };

  const handleDeleteEvent = async (eventId: string) => {
    await archiveRepository.deleteEvent(eventId);
    setEvents(await archiveRepository.listEvents());
  };

  const handleAddLibraryMedia = async (
    eventId: string,
    item: Omit<MediaItem, 'id' | 'eventId'>
  ) => {
    await archiveRepository.addMediaItem(eventId, item);
    setEvents(await archiveRepository.listEvents());
  };

  const handleUpdateMediaItem = async (
    eventId: string,
    mediaId: string,
    patch: Partial<Pick<MediaItem, 'title' | 'caption' | 'credit'>>
  ) => {
    await archiveRepository.updateMediaItem(eventId, mediaId, patch);
    setEvents(await archiveRepository.listEvents());
  };

  const handleRemoveMediaItem = async (eventId: string, mediaId: string) => {
    await archiveRepository.removeMediaItem(eventId, mediaId);
    setEvents(await archiveRepository.listEvents());
  };

  const handleSetCoverImage = async (
    eventId: string,
    imageUrl: string,
    caption?: string
  ) => {
    await archiveRepository.setCoverImage(eventId, imageUrl, caption);
    setEvents(await archiveRepository.listEvents());
  };

  const handleResetDemoData = async () => {
    const reset = await archiveRepository.resetDemoData();
    setEvents(reset);
  };

  if (loading) {
    return <ArchiveSkeleton />;
  }

  if (route.view === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard
          events={events}
          onNavigate={(r) => navigate(r)}
          onCreateEvent={handleCreateEvent}
          onUpdateEvent={handleUpdateEvent}
          onSetPublishStatus={handleSetPublishStatus}
          onDeleteEvent={handleDeleteEvent}
          onAddLibraryMedia={handleAddLibraryMedia}
          onUpdateMediaItem={handleUpdateMediaItem}
          onRemoveMediaItem={handleRemoveMediaItem}
          onSetCoverImage={handleSetCoverImage}
          onResetDemoData={handleResetDemoData}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col archive-page-canvas text-[#241812] overflow-x-clip">
        <PublicHeader
          route={route}
          events={publishedEvents}
          onNavigate={(r, sectionId) => navigate(r, sectionId)}
        />

        <main className="flex-1 relative z-[10] isolate">
          <div
            ref={routeStageRef}
            key={routeKey}
            data-testid="archive-route-stage"
            data-route-view={route.view}
            className="min-h-screen"
          >
            {route.view === 'home' && (
              <HomeView
                events={publishedEvents}
                onNavigate={(r) => navigate(r)}
                onOpenMedia={(items, index, eventTitle, sourceRect) =>
                  setViewer({ items, index, initialIndex: index, eventTitle, sourceRect })
                }
              />
            )}

            {route.view === 'explore' && (
              <ExploreView
                events={publishedEvents}
                collections={collections}
                initialCollectionId={route.collectionId}
                initialQuery={route.query}
                onClearCollection={() => navigate({ view: 'explore' })}
                onNavigate={(r) => navigate(r)}
              />
            )}

            {route.view === 'story' && (
              <OurStoryView
                events={publishedEvents}
                totalMediaPlates={totalMediaPlates}
                onNavigate={(r) => navigate(r)}
              />
            )}

            {route.view === 'event' && (
              <EventDetailView
                event={activeEvent}
                relatedEvents={relatedEvents}
                onNavigate={(r) => navigate(r)}
                onOpenMedia={(items, index, eventTitle, sourceRect) =>
                  setViewer({ items, index, initialIndex: index, eventTitle, sourceRect })
                }
              />
            )}
          </div>
        </main>

        <PublicFooter
          totalPublishedEvents={publishedEvents.length}
          totalMediaPlates={totalMediaPlates}
          onNavigate={(r, sectionId) => navigate(r, sectionId)}
        />

        <SeamlessPageTransitionLayer ref={seamlessLayerRef} />

        <MediaViewerModal
          items={viewer?.items ?? []}
          activeIndex={viewer ? viewer.index : null}
          initialIndex={viewer?.initialIndex ?? null}
          sourceRect={viewer?.sourceRect}
          eventTitle={viewer?.eventTitle}
          onClose={() => setViewer(null)}
          onSelectIndex={(index) =>
            setViewer((prev) => (prev ? { ...prev, index } : null))
          }
        />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  const [route, setRoute] = useState<PublicRoute>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '')
  );
  const [viewer, setViewer] = useState<MediaViewerState | null>(null);

  return (
    <SmoothScrollProvider
      disabled={route.view === 'admin'}
      modalOpen={Boolean(viewer)}
    >
      <AppContent
        route={route}
        setRoute={setRoute}
        viewer={viewer}
        setViewer={setViewer}
      />
    </SmoothScrollProvider>
  );
}
