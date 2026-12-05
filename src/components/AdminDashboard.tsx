import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Images,
  Info,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  ArchiveEvent,
  EventFormValues,
  MediaItem,
  PublicRoute,
  PublishStatus,
} from '../types/archive';
import { formatEditorialDate } from '../utils/archiveLogic';
import { AdminEventForm } from './AdminEventForm';
import { AdminMediaPanel } from './AdminMediaPanel';
import { ArchivalImage } from './ArchivalImage';
import { BrandWordmark } from './BrandWordmark';

interface AdminDashboardProps {
  events: ArchiveEvent[];
  onNavigate: (route: PublicRoute) => void;
  onCreateEvent: (values: EventFormValues) => Promise<ArchiveEvent>;
  onUpdateEvent: (eventId: string, values: EventFormValues) => Promise<ArchiveEvent>;
  onSetPublishStatus: (eventId: string, status: PublishStatus) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onAddLibraryMedia: (
    eventId: string,
    item: Omit<MediaItem, 'id' | 'eventId'>
  ) => Promise<void>;
  onUpdateMediaItem: (
    eventId: string,
    mediaId: string,
    patch: Partial<Pick<MediaItem, 'title' | 'caption' | 'credit'>>
  ) => Promise<void>;
  onRemoveMediaItem: (eventId: string, mediaId: string) => Promise<void>;
  onSetCoverImage: (eventId: string, imageUrl: string, caption?: string) => Promise<void>;
  onResetDemoData: () => Promise<void>;
}

type AdminTab = 'events' | 'media';
type StatusFilter = 'all' | 'published' | 'draft';

export function AdminDashboard({
  events,
  onNavigate,
  onCreateEvent,
  onUpdateEvent,
  onSetPublishStatus,
  onDeleteEvent,
  onAddLibraryMedia,
  onUpdateMediaItem,
  onRemoveMediaItem,
  onSetCoverImage,
  onResetDemoData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingEvent, setEditingEvent] = useState<ArchiveEvent | null>(null);
  const [selectedMediaEventId, setSelectedMediaEventId] = useState<string>(
    events[0]?.id ?? ''
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const publishedCount = useMemo(
    () => events.filter((e) => e.status === 'published').length,
    [events]
  );
  const draftCount = events.length - publishedCount;
  const totalMediaCount = useMemo(
    () => events.reduce((acc, e) => acc + e.media.length, 0),
    [events]
  );

  const visibleEvents = useMemo(() => {
    if (statusFilter === 'all') return events;
    return events.filter((e) => e.status === statusFilter);
  }, [events, statusFilter]);

  const showFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => setFeedbackMessage(null), 3500);
  };

  const handleCreateSubmit = async (values: EventFormValues) => {
    const created = await onCreateEvent(values);
    setFormMode('closed');
    setEditingEvent(null);
    setSelectedMediaEventId(created.id);
    showFeedback(`Created folio "${created.title}".`);
  };

  const handleEditSubmit = async (values: EventFormValues) => {
    if (!editingEvent) return;
    const updated = await onUpdateEvent(editingEvent.id, values);
    setFormMode('closed');
    setEditingEvent(null);
    showFeedback(`Saved changes to "${updated.title}".`);
  };

  const handleTogglePublish = async (event: ArchiveEvent) => {
    const nextStatus: PublishStatus = event.status === 'published' ? 'draft' : 'published';
    await onSetPublishStatus(event.id, nextStatus);
    showFeedback(
      nextStatus === 'published'
        ? `Published "${event.title}" to the public archive.`
        : `Unpublished "${event.title}" (moved to drafts).`
    );
  };

  const handleConfirmDelete = async (event: ArchiveEvent) => {
    await onDeleteEvent(event.id);
    setPendingDeleteId(null);
    showFeedback(`Deleted "${event.title}" from demonstration archive.`);
  };

  const openMediaForEvent = (eventId: string) => {
    setSelectedMediaEventId(eventId);
    setFormMode('closed');
    setActiveTab('media');
  };

  return (
    <div className="min-h-screen archive-page-canvas text-[#171614] flex flex-col">
      {/* Dedicated Separate Admin Header */}
      <header className="bg-[#141312] text-[#F6F3EE] border-b border-[#2A2825]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <BrandWordmark tone="light" size="sm" />
            <span className="h-4 w-px bg-white/20 hidden sm:inline-block" aria-hidden="true" />
            <span className="text-xs font-mono uppercase tracking-[0.12em] text-[#C69B6D] hidden sm:inline whitespace-nowrap">
              Archive Studio
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'home' })}
            className="inline-flex items-center gap-2 px-4 py-2 border border-white/25 text-xs font-medium text-[#F6F3EE] hover:bg-[#F6F3EE] hover:text-[#141312] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Public Archive
          </button>
        </div>
      </header>

      {/* Honest Firebase-Readiness Notice */}
      <div className="bg-[var(--ivory-canvas-soft)] border-b border-[var(--ivory-divider)]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4C4740]">
          <p className="inline-flex items-start sm:items-center gap-2">
            <Info className="w-4 h-4 text-[#8C643C] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              Preliminary Administration Preview · Demonstration data is stored locally in this
              browser. Firebase Authentication, Cloud Firestore, and Firebase Storage are not yet
              connected.
            </span>
          </p>
          <button
            type="button"
            onClick={async () => {
              await onResetDemoData();
              showFeedback('Restored original demonstration archive dataset.');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171614] hover:text-[#8C643C] whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </div>

      {/* Admin Workspace Body */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-10 space-y-8">
        {/* Top Metrics Strip & Primary Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--ivory-divider)]">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171614]">
              Archive Administration
            </h1>
            <p className="mt-2 font-mono text-xs text-[#6E685F] tabular-nums">
              {events.length} Total Folios · {publishedCount} Published · {draftCount} Draft ·{' '}
              {totalMediaCount} Catalogued Plates
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex border border-[#D4CEC2] bg-white"
              role="tablist"
              aria-label="Administration sections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'events'}
                onClick={() => {
                  setActiveTab('events');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'events'
                    ? 'bg-[#171614] text-[#F6F3EE]'
                    : 'text-[#5C574F] hover:text-[#171614]'
                }`}
              >
                <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
                Event Management
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'media'}
                onClick={() => {
                  setActiveTab('media');
                  setFormMode('closed');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'media'
                    ? 'bg-[#171614] text-[#F6F3EE]'
                    : 'text-[#5C574F] hover:text-[#171614]'
                }`}
              >
                <Images className="w-3.5 h-3.5" aria-hidden="true" />
                Media & Uploads
              </button>
            </div>

            {activeTab === 'events' && formMode === 'closed' && (
              <button
                type="button"
                onClick={() => {
                  setEditingEvent(null);
                  setFormMode('create');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8C643C] text-[#FAF8F4] text-xs font-medium hover:bg-[#171614] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                New Event
              </button>
            )}
          </div>
        </div>

        {feedbackMessage && (
          <div
            role="status"
            className="px-4 py-3 bg-[#171614] text-[#F6F3EE] text-xs font-medium flex items-center justify-between"
          >
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Active Section */}
        {activeTab === 'events' ? (
          formMode !== 'closed' ? (
            <AdminEventForm
              mode={formMode}
              initialEvent={editingEvent}
              onCancel={() => {
                setFormMode('closed');
                setEditingEvent(null);
              }}
              onSubmit={formMode === 'create' ? handleCreateSubmit : handleEditSubmit}
            />
          ) : (
            <section aria-label="Event management table" className="bg-[var(--ivory-surface)] border border-[var(--ivory-border)] rounded-xl overflow-hidden shadow-[var(--ivory-shadow-soft)]">
              {/* Status Filter Bar */}
              <div className="px-6 py-4 border-b border-[#E6E0D6] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2" role="group" aria-label="Filter events by status">
                  {(
                    [
                      ['all', `All (${events.length})`],
                      ['published', `Published (${publishedCount})`],
                      ['draft', `Drafts (${draftCount})`],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      aria-pressed={statusFilter === val}
                      className={`px-3 py-1.5 text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                        statusFilter === val
                          ? 'bg-[#171614] text-[#F6F3EE] border-[#171614]'
                          : 'border-[#DCD6CB] text-[#5C574F] hover:border-[#171614] hover:text-[#171614]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Responsive Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E0D6] text-[11px] font-mono uppercase tracking-[0.1em] text-[#7D766C] bg-[#FAF9F6]">
                      <th className="py-3.5 px-6 font-medium">Event Folio</th>
                      <th className="py-3.5 px-4 font-medium">Date</th>
                      <th className="py-3.5 px-4 font-medium">Category</th>
                      <th className="py-3.5 px-4 font-medium">Plates</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-6 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-sm">
                    {visibleEvents.map((event) => {
                      const confirmingDelete = pendingDeleteId === event.id;
                      return (
                        <tr key={event.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-4 min-w-[240px]">
                              <ArchivalImage
                                src={event.coverImageUrl}
                                alt={event.title}
                                className="w-16 h-11 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-serif text-lg text-[#171614] leading-snug">
                                  {event.title}
                                </p>
                                <p className="text-xs text-[#6E685F] font-mono tabular-nums">
                                  {event.accessionNumber} · {event.venue}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 font-mono text-xs text-[#5C574F] whitespace-nowrap tabular-nums">
                            {formatEditorialDate(event.date)}
                          </td>
                          <td className="py-4 px-4 text-xs text-[#5C574F] whitespace-nowrap">
                            {event.category}
                          </td>
                          <td className="py-4 px-4 font-mono text-xs text-[#5C574F] tabular-nums">
                            {event.media.length}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`font-mono text-xs ${
                                event.status === 'published'
                                  ? 'text-[#23573A] font-medium'
                                  : 'text-[#8C643C]'
                              }`}
                            >
                              {event.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            {confirmingDelete ? (
                              <div className="inline-flex items-center gap-2 text-xs">
                                <span className="text-[#6E685F]">Delete?</span>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDelete(event)}
                                  className="px-2.5 py-1 bg-[#9E3324] text-white cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(null)}
                                  className="px-2.5 py-1 border border-[#D4CEC2] text-[#5C574F] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePublish(event)}
                                  aria-label={
                                    event.status === 'published'
                                      ? `Unpublish ${event.title}`
                                      : `Publish ${event.title}`
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D4CEC2] text-xs text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
                                >
                                  {event.status === 'published' ? (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                      Unpublish
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                      Publish
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEvent(event);
                                    setFormMode('edit');
                                  }}
                                  aria-label={`Edit ${event.title}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#D4CEC2] text-xs text-[#5C574F] hover:text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openMediaForEvent(event.id)}
                                  aria-label={`Manage media for ${event.title}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#D4CEC2] text-xs text-[#5C574F] hover:text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
                                >
                                  <Images className="w-3.5 h-3.5" aria-hidden="true" />
                                  Media
                                </button>

                                {event.status === 'published' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigate({ view: 'event', slug: event.slug })
                                    }
                                    aria-label={`View public folio for ${event.title}`}
                                    className="inline-flex items-center justify-center w-8 h-8 text-[#5C574F] hover:text-[#171614] cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(event.id)}
                                  aria-label={`Delete ${event.title}`}
                                  className="inline-flex items-center justify-center w-8 h-8 text-[#7D766C] hover:text-[#9E3324] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )
        ) : (
          <AdminMediaPanel
            events={events}
            selectedEventId={selectedMediaEventId}
            onSelectEventId={setSelectedMediaEventId}
            onAddLibraryMedia={onAddLibraryMedia}
            onUpdateMediaItem={onUpdateMediaItem}
            onRemoveMediaItem={onRemoveMediaItem}
            onSetCoverImage={onSetCoverImage}
          />
        )}
      </main>
    </div>
  );
}
