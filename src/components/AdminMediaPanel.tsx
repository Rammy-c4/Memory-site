import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Film,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { ARCHIVAL_MEDIA_LIBRARY } from '../data/seedData';
import type { ArchiveEvent, MediaItem, StagedUploadFile } from '../types/archive';
import { formatFileSize } from '../utils/archiveLogic';
import { ArchivalImage } from './ArchivalImage';

interface AdminMediaPanelProps {
  events: ArchiveEvent[];
  selectedEventId: string;
  onSelectEventId: (eventId: string) => void;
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
}

export function AdminMediaPanel({
  events,
  selectedEventId,
  onSelectEventId,
  onAddLibraryMedia,
  onUpdateMediaItem,
  onRemoveMediaItem,
  onSetCoverImage,
}: AdminMediaPanelProps) {
  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0];

  const [stagedFiles, setStagedFiles] = useState<StagedUploadFile[]>([]);
  const [uploadAttemptNotice, setUploadAttemptNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCredit, setEditCredit] = useState('');
  const [libraryAssetId, setLibraryAssetId] = useState(ARCHIVAL_MEDIA_LIBRARY[0].id);
  const [libraryMediaType, setLibraryMediaType] = useState<'photo' | 'video'>('photo');
  const [libraryTitle, setLibraryTitle] = useState('');
  const [libraryNotice, setLibraryNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      for (const file of stagedFiles) {
        if (file.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(file.previewUrl);
        }
      }
    };
  }, []);

  const stageLocalFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadAttemptNotice(null);

    const added: StagedUploadFile[] = [];
    Array.from(fileList).forEach((file) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isImage && !isVideo) return;

      added.push({
        id: `staged-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
        mediaType: isVideo ? 'video' : 'photo',
        sizeBytes: file.size,
        previewUrl: URL.createObjectURL(file),
        caption: '',
        credit: '',
        status: 'staged',
      });
    });

    if (added.length > 0) {
      setStagedFiles((prev) => [...added, ...prev]);
    }
  };

  const removeStagedFile = (id: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleCloudUploadAttempt = () => {
    // Explicitly honest: never pretend cloud uploads have succeeded before Firebase Storage is wired.
    setStagedFiles((prev) =>
      prev.map((file) => ({
        ...file,
        status: 'unavailable',
        statusMessage: 'Firebase Storage is not connected yet.',
      }))
    );
    setUploadAttemptNotice(
      'Cloud upload unavailable: Firebase Storage is not connected yet. Files remain staged locally for inspection and were not uploaded.'
    );
  };

  const startEditingMedia = (item: MediaItem) => {
    setEditingMediaId(item.id);
    setEditTitle(item.title);
    setEditCaption(item.caption);
    setEditCredit(item.credit);
  };

  const saveEditingMedia = async (mediaId: string) => {
    if (!activeEvent) return;
    await onUpdateMediaItem(activeEvent.id, mediaId, {
      title: editTitle.trim() || 'Untitled Plate',
      caption: editCaption.trim(),
      credit: editCredit.trim() || 'Archive Contributor',
    });
    setEditingMediaId(null);
  };

  const handleAttachFromLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    const asset = ARCHIVAL_MEDIA_LIBRARY.find((a) => a.id === libraryAssetId);
    if (!asset) return;

    const title = libraryTitle.trim() || asset.label;
    await onAddLibraryMedia(activeEvent.id, {
      type: libraryMediaType,
      title,
      caption: `Attached from demonstration archival library (${asset.label}).`,
      credit: 'Archive Studio',
      capturedAt: activeEvent.date,
      aspectRatio: asset.aspectRatio,
      url: asset.url,
      posterUrl: libraryMediaType === 'video' ? asset.url : undefined,
      reelFrames: libraryMediaType === 'video' ? [asset.url, activeEvent.coverImageUrl] : undefined,
      durationSeconds: libraryMediaType === 'video' ? 64 : undefined,
    });
    setLibraryTitle('');
    setLibraryNotice(`Added "${title}" to ${activeEvent.title}.`);
    window.setTimeout(() => setLibraryNotice(null), 3000);
  };

  if (!activeEvent) {
    return (
      <div className="p-10 bg-white border border-[#DCD6CB] text-center">
        <p className="font-serif text-2xl text-[#171614]">No events available for media management.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Event Selector Header */}
      <div className="bg-white border border-[#DCD6CB] p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1 max-w-md">
          <label
            htmlFor="media-event-select"
            className="block text-xs font-mono uppercase tracking-[0.1em] text-[#6E685F] mb-2"
          >
            Select Event Folio
          </label>
          <select
            id="media-event-select"
            value={activeEvent.id}
            onChange={(e) => onSelectEventId(e.target.value)}
            className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614]"
          >
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.accessionNumber} — {evt.title} ({evt.media.length} items)
              </option>
            ))}
          </select>
        </div>

        <p className="font-mono text-xs text-[#6E685F] tabular-nums">
          {activeEvent.media.filter((m) => m.type === 'photo').length} photographs ·{' '}
          {activeEvent.media.filter((m) => m.type === 'video').length} video highlights
        </p>
      </div>

      {/* Upload Interface (Honest Firebase Storage Staging Queue) */}
      <section
        aria-label="Media upload interface"
        className="bg-white border border-[#DCD6CB] p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#8C643C]">
              Cloud Storage Staging
            </p>
            <h2 className="mt-1 font-serif text-2xl text-[#171614]">Upload Photographs & Video</h2>
            <p className="mt-1 text-sm text-[#5C574F]">
              Stage local images or video files to inspect metadata before Firebase Storage is
              connected.
            </p>
          </div>
          <span className="font-mono text-xs text-[#7D766C] shrink-0">
            Storage status: Not connected
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            stageLocalFiles(e.dataTransfer.files);
          }}
          className={`border border-dashed p-8 text-center transition-colors ${
            isDragging
              ? 'border-[#8C643C] bg-[#F6F3EE]'
              : 'border-[#CFC8BB] bg-[#FAF9F6]'
          }`}
        >
          <Upload className="w-6 h-6 mx-auto text-[#6E685F]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#171614]">
            Drag photographs or videos here, or select files from your device
          </p>
          <p className="mt-1 text-xs text-[#6E685F]">
            Supports JPEG, PNG, WebP, MP4, and WebM. Files are inspected locally only until Firebase
            Storage is configured.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => {
              stageLocalFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
            id="admin-media-file-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 border border-[#171614] text-xs font-medium text-[#171614] hover:bg-[#171614] hover:text-[#F6F3EE] transition-colors cursor-pointer"
          >
            Choose Local Files
          </button>
        </div>

        {/* Staged Files Queue */}
        {stagedFiles.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs font-mono text-[#5C574F] tabular-nums">
                {stagedFiles.length} {stagedFiles.length === 1 ? 'file' : 'files'} staged locally
              </p>
              <button
                type="button"
                onClick={handleCloudUploadAttempt}
                className="px-4 py-2 bg-[#171614] text-[#F6F3EE] text-xs font-medium hover:bg-[#8C643C] transition-colors cursor-pointer"
              >
                Upload to Cloud Storage
              </button>
            </div>

            <ul className="divide-y divide-[#E6E0D6] border border-[#E6E0D6]">
              {stagedFiles.map((file) => (
                <li key={file.id} className="p-3.5 flex items-center gap-4">
                  <div className="w-16 h-12 bg-[#171614] shrink-0 overflow-hidden flex items-center justify-center">
                    {file.mediaType === 'photo' ? (
                      <img
                        src={file.previewUrl}
                        alt={file.fileName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className="w-5 h-5 text-[#C69B6D]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#171614] truncate">{file.fileName}</p>
                    <p className="text-xs font-mono text-[#6E685F] tabular-nums">
                      {file.mimeType} · {formatFileSize(file.sizeBytes)} ·{' '}
                      <span
                        className={
                          file.status === 'unavailable' ? 'text-[#9E3324]' : 'text-[#8C643C]'
                        }
                      >
                        {file.status === 'unavailable'
                          ? 'Not uploaded (Storage disconnected)'
                          : 'Staged locally'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStagedFile(file.id)}
                    aria-label={`Remove staged file ${file.fileName}`}
                    className="w-9 h-9 inline-flex items-center justify-center text-[#6E685F] hover:text-[#9E3324] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Always-available explicit cloud upload check button even before selecting files */}
        {stagedFiles.length === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EFECE5]">
            <p className="text-xs text-[#6E685F]">
              Firebase Storage integration is scheduled for the backend connection phase.
            </p>
            <button
              type="button"
              onClick={handleCloudUploadAttempt}
              className="px-4 py-2 border border-[#D4CEC2] text-xs font-medium text-[#5C574F] hover:text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
            >
              Test Cloud Upload Status
            </button>
          </div>
        )}

        {uploadAttemptNotice && (
          <div
            role="status"
            className="p-4 bg-[#FDF6F2] border border-[#DFC4B8] flex items-start gap-3 text-xs text-[#6B2D1F]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{uploadAttemptNotice}</p>
          </div>
        )}
      </section>

      {/* Attach Existing Demonstration Plate (Working Local Media Management) */}
      <section className="bg-white border border-[#DCD6CB] p-6">
        <div className="pb-4 border-b border-[#E6E0D6]">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#8C643C]">
            Demonstration Library
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[#171614]">
            Attach Existing Archival Plate to Folio
          </h2>
        </div>

        <form
          onSubmit={handleAttachFromLibrary}
          className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-4">
            <label htmlFor="lib-asset-select" className="block text-xs font-medium text-[#171614] mb-1.5">
              Archival Asset
            </label>
            <select
              id="lib-asset-select"
              value={libraryAssetId}
              onChange={(e) => setLibraryAssetId(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614]"
            >
              {ARCHIVAL_MEDIA_LIBRARY.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="lib-media-type" className="block text-xs font-medium text-[#171614] mb-1.5">
              Format
            </label>
            <select
              id="lib-media-type"
              value={libraryMediaType}
              onChange={(e) => setLibraryMediaType(e.target.value as 'photo' | 'video')}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614]"
            >
              <option value="photo">Photograph</option>
              <option value="video">Video Reel</option>
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="lib-media-title" className="block text-xs font-medium text-[#171614] mb-1.5">
              Plate Title
            </label>
            <input
              id="lib-media-title"
              type="text"
              value={libraryTitle}
              onChange={(e) => setLibraryTitle(e.target.value)}
              placeholder="Optional custom plate title"
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 bg-[#171614] text-[#F6F3EE] text-xs font-medium hover:bg-[#8C643C] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              Attach
            </button>
          </div>
        </form>

        {libraryNotice && (
          <p role="status" className="mt-3 text-xs text-[#2E5B3E] inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {libraryNotice}
          </p>
        )}
      </section>

      {/* Catalogued Media Items in Selected Event */}
      <section className="bg-white border border-[#DCD6CB] p-6">
        <h2 className="font-serif text-2xl text-[#171614] pb-4 border-b border-[#E6E0D6]">
          Catalogued Plates in “{activeEvent.title}”
        </h2>

        {activeEvent.media.length === 0 ? (
          <p className="py-10 text-sm text-[#5C574F] text-center">
            No media items attached to this event yet.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeEvent.media.map((item) => {
              const isCover = item.url === activeEvent.coverImageUrl && item.type === 'photo';
              const isEditing = editingMediaId === item.id;

              return (
                <div key={item.id} className="border border-[#E6E0D6] flex flex-col">
                  <div className="relative aspect-[4/3]">
                    <ArchivalImage
                      src={item.posterUrl || item.url}
                      alt={item.title}
                      className="w-full h-full"
                    />
                    {item.type === 'video' && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-[#111110]/85 text-white text-[11px] font-mono">
                        Video Highlight
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          aria-label="Edit media title"
                          className="w-full h-9 px-2.5 border border-[#D4CEC2] text-sm"
                        />
                        <textarea
                          rows={2}
                          value={editCaption}
                          onChange={(e) => setEditCaption(e.target.value)}
                          aria-label="Edit media caption"
                          className="w-full p-2.5 border border-[#D4CEC2] text-xs"
                        />
                        <input
                          type="text"
                          value={editCredit}
                          onChange={(e) => setEditCredit(e.target.value)}
                          aria-label="Edit photographer credit"
                          className="w-full h-9 px-2.5 border border-[#D4CEC2] text-xs"
                        />
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => saveEditingMedia(item.id)}
                            className="px-3 py-1.5 bg-[#171614] text-white text-xs cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMediaId(null)}
                            className="px-3 py-1.5 border border-[#D4CEC2] text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-lg text-[#171614] leading-snug">
                            {item.title}
                          </h3>
                          {isCover && (
                            <span className="text-[11px] font-mono text-[#8C643C] shrink-0">
                              Cover
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#5C574F] leading-relaxed line-clamp-2">
                          {item.caption}
                        </p>
                        <p className="mt-2 font-mono text-[11px] text-[#7D766C]">{item.credit}</p>

                        <div className="mt-auto pt-4 flex flex-wrap items-center gap-3 text-xs border-t border-[#EFECE5] mt-4">
                          <button
                            type="button"
                            onClick={() => startEditingMedia(item)}
                            className="text-[#171614] hover:text-[#8C643C] underline cursor-pointer"
                          >
                            Edit caption
                          </button>
                          {item.type === 'photo' && !isCover && (
                            <button
                              type="button"
                              onClick={() =>
                                onSetCoverImage(activeEvent.id, item.url, item.caption)
                              }
                              className="inline-flex items-center gap-1 text-[#5C574F] hover:text-[#171614] cursor-pointer"
                            >
                              <Star className="w-3 h-3" aria-hidden="true" />
                              Set cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveMediaItem(activeEvent.id, item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="ml-auto text-[#8A4436] hover:text-[#9E3324] cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
