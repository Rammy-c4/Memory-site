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
  GSAP_EASE,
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
import {
  compute3DRouteTransition,
  getRouteTransitionDirection,
  type RectBox,
} from './utils/motion';
import { AdminDashboard } from './components/AdminDashboard';
import { ArchiveSkeleton } from './components/ArchiveSkeleton';
import { EventDetailView } from './components/EventDetailView';
import { ExploreView } from './components/ExploreView';
import { HomeView } from './components/HomeView';
import { MediaViewerModal } from './components/MediaViewerModal';
import { OurStoryView } from './components/OurStoryView';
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
  const transitionDirectionRef = useRef<1 | -1>(1);
  const hasMountedRouteRef = useRef(false);

  useEffect(() => {
    currentRouteRef.current = route;
  }, [route]);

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

      transitionDirectionRef.current = getRouteTransitionDirection(prev.view, next.view);
      scrollHistoryRef.current.set(prevHash, window.scrollY);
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

      if (!stage || getPrefersReducedMotion()) {
        refreshScrollTriggers();
        return;
      }

      const cfg = compute3DRouteTransition(transitionDirectionRef.current, false);
      gsap.fromTo(
        stage,
        {
          opacity: 0,
          x: cfg.fromX * 0.5,
          y: cfg.fromY,
          rotationY: cfg.fromRotateY * 0.55,
          scale: 0.992,
          transformPerspective: cfg.perspectivePx,
          transformOrigin: cfg.transformOrigin,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          rotationY: 0,
          scale: 1,
          duration: 0.38,
          ease: GSAP_EASE.editorial,
          clearProps: 'transform,opacity,transformOrigin',
          onComplete: () => {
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
      if (typeof window !== 'undefined') {
        scrollHistoryRef.current.set(prevHash, window.scrollY);
      }

      transitionDirectionRef.current = getRouteTransitionDirection(prev.view, nextRoute.view);
      currentRouteRef.current = nextRoute;
      const nextHash = serializeHashRoute(nextRoute);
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

  const publishedEvents = useMemo(() => getPublishedEvents(events), [events]);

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
      <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#241610] overflow-x-clip">
        <PublicHeader
          route={route}
          events={publishedEvents}
          onNavigate={(r, sectionId) => navigate(r, sectionId)}
        />

        <main className="flex-1">
          <div
            ref={routeStageRef}
            key={routeKey}
            data-testid="archive-route-stage"
            data-route-view={route.view}
          >
            {route.view === 'home' && (
              <HomeView
                events={publishedEvents}
                collections={collections}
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
