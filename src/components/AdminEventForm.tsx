import { useState } from 'react';
import { X } from 'lucide-react';
import { ARCHIVAL_MEDIA_LIBRARY, EVENT_CATEGORIES } from '../data/seedData';
import type {
  ArchiveEvent,
  EventFormValues,
  EventValidationErrors,
} from '../types/archive';
import { validateEventInput } from '../utils/archiveLogic';
import { ArchivalImage } from './ArchivalImage';

interface AdminEventFormProps {
  mode: 'create' | 'edit';
  initialEvent?: ArchiveEvent | null;
  onCancel: () => void;
  onSubmit: (values: EventFormValues) => Promise<void>;
}

function buildInitialValues(event?: ArchiveEvent | null): EventFormValues {
  if (!event) {
    return {
      title: '',
      subtitle: '',
      date: '',
      venue: '',
      location: '',
      category: 'Symposium',
      description: '',
      curatorialNote: '',
      coverImageUrl: ARCHIVAL_MEDIA_LIBRARY[0].url,
      coverImageCaption: '',
      featured: false,
      historical: false,
      status: 'draft',
      tagsInput: '',
    };
  }
  return {
    title: event.title,
    subtitle: event.subtitle,
    date: event.date,
    venue: event.venue,
    location: event.location,
    category: event.category,
    description: event.description,
    curatorialNote: event.curatorialNote,
    coverImageUrl: event.coverImageUrl,
    coverImageCaption: event.coverImageCaption,
    featured: event.featured,
    historical: event.historical,
    status: event.status,
    tagsInput: event.tags.join(', '),
  };
}

export function AdminEventForm({
  mode,
  initialEvent,
  onCancel,
  onSubmit,
}: AdminEventFormProps) {
  const [values, setValues] = useState<EventFormValues>(() => buildInitialValues(initialEvent));
  const [errors, setErrors] = useState<EventValidationErrors>({});
  const [saving, setSaving] = useState(false);

  const updateField = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEventInput(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(values);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label={mode === 'create' ? 'Create event form' : 'Edit event form'}
      className="bg-white border border-[#DCD6CB]"
    >
      <div className="px-6 py-5 border-b border-[#E6E0D6] flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#8C643C]">
            {mode === 'create' ? 'New Archival Record' : `Editing ${initialEvent?.accessionNumber ?? ''}`}
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#171614]">
            {mode === 'create' ? 'Create Event Folio' : 'Edit Event Details'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close event form"
          className="inline-flex items-center justify-center w-10 h-10 text-[#5C574F] hover:text-[#171614] hover:bg-[#F6F3EE] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Title */}
          <div className="md:col-span-2">
            <label htmlFor="event-title" className="block text-xs font-medium text-[#171614] mb-1.5">
              Event Title <span className="text-[#9E3324]">*</span>
            </label>
            <input
              id="event-title"
              type="text"
              value={values.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Spring Symposium on Urban Ecology"
              aria-invalid={Boolean(errors.title)}
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
            {errors.title && (
              <p role="alert" className="mt-1.5 text-xs text-[#9E3324]">
                {errors.title}
              </p>
            )}
          </div>

          {/* Subtitle */}
          <div className="md:col-span-2">
            <label htmlFor="event-subtitle" className="block text-xs font-medium text-[#171614] mb-1.5">
              Editorial Deck / Subtitle
            </label>
            <input
              id="event-subtitle"
              type="text"
              value={values.subtitle}
              onChange={(e) => updateField('subtitle', e.target.value)}
              placeholder="Concise one-line summary displayed beneath the title"
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
          </div>

          {/* Date */}
          <div>
            <label htmlFor="event-date" className="block text-xs font-medium text-[#171614] mb-1.5">
              Event Date <span className="text-[#9E3324]">*</span>
            </label>
            <input
              id="event-date"
              type="date"
              value={values.date}
              onChange={(e) => updateField('date', e.target.value)}
              aria-invalid={Boolean(errors.date)}
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm font-mono tabular-nums text-[#171614] focus:border-[#171614]"
            />
            {errors.date && (
              <p role="alert" className="mt-1.5 text-xs text-[#9E3324]">
                {errors.date}
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="event-category" className="block text-xs font-medium text-[#171614] mb-1.5">
              Category <span className="text-[#9E3324]">*</span>
            </label>
            <select
              id="event-category"
              value={values.category}
              onChange={(e) =>
                updateField('category', e.target.value as EventFormValues['category'])
              }
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* Venue */}
          <div>
            <label htmlFor="event-venue" className="block text-xs font-medium text-[#171614] mb-1.5">
              Venue <span className="text-[#9E3324]">*</span>
            </label>
            <input
              id="event-venue"
              type="text"
              value={values.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="e.g. Main Timber Auditorium"
              aria-invalid={Boolean(errors.venue)}
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
            {errors.venue && (
              <p role="alert" className="mt-1.5 text-xs text-[#9E3324]">
                {errors.venue}
              </p>
            )}
          </div>

          {/* Location */}
          <div>
            <label htmlFor="event-location" className="block text-xs font-medium text-[#171614] mb-1.5">
              Wing / Location
            </label>
            <input
              id="event-location"
              type="text"
              value={values.location}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="e.g. North Wing, Second Floor"
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label
              htmlFor="event-description"
              className="block text-xs font-medium text-[#171614] mb-1.5"
            >
              Brief Description (Optional)
            </label>
            <textarea
              id="event-description"
              rows={3}
              value={values.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Optional one-sentence overview of the event..."
              aria-invalid={Boolean(errors.description)}
              className="w-full p-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] leading-relaxed focus:border-[#171614]"
            />
            {errors.description && (
              <p role="alert" className="mt-1.5 text-xs text-[#9E3324]">
                {errors.description}
              </p>
            )}
          </div>

          {/* Curatorial Note & Tags */}
          <div>
            <label
              htmlFor="event-curatorial-note"
              className="block text-xs font-medium text-[#171614] mb-1.5"
            >
              Curatorial / Photographic Note
            </label>
            <input
              id="event-curatorial-note"
              type="text"
              value={values.curatorialNote}
              onChange={(e) => updateField('curatorialNote', e.target.value)}
              placeholder="Camera format, lighting provenance, or restoration note"
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
          </div>

          <div>
            <label htmlFor="event-tags" className="block text-xs font-medium text-[#171614] mb-1.5">
              Subject Tags (comma-separated)
            </label>
            <input
              id="event-tags"
              type="text"
              value={values.tagsInput}
              onChange={(e) => updateField('tagsInput', e.target.value)}
              placeholder="keynote, photography, exhibition"
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
          </div>
        </div>

        {/* Cover Photograph Selector */}
        <div className="pt-4 border-t border-[#E6E0D6]">
          <span className="block text-xs font-medium text-[#171614] mb-2">
            Cover Photograph (Demonstration Library) <span className="text-[#9E3324]">*</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ARCHIVAL_MEDIA_LIBRARY.map((asset) => {
              const selected = values.coverImageUrl === asset.url;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => updateField('coverImageUrl', asset.url)}
                  aria-pressed={selected}
                  className={`text-left border p-1.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#171614] bg-[#F6F3EE]'
                      : 'border-[#E6E0D6] hover:border-[#8C643C]'
                  }`}
                >
                  <ArchivalImage src={asset.url} alt={asset.label} className="w-full aspect-[4/3]" />
                  <p className="mt-1.5 text-[11px] text-[#5C574F] truncate">{asset.label}</p>
                </button>
              );
            })}
          </div>
          {errors.coverImageUrl && (
            <p role="alert" className="mt-1.5 text-xs text-[#9E3324]">
              {errors.coverImageUrl}
            </p>
          )}

          <div className="mt-4">
            <label
              htmlFor="event-cover-caption"
              className="block text-xs font-medium text-[#171614] mb-1.5"
            >
              Cover Photograph Caption
            </label>
            <input
              id="event-cover-caption"
              type="text"
              value={values.coverImageCaption}
              onChange={(e) => updateField('coverImageCaption', e.target.value)}
              placeholder="Descriptive figure caption for the cover plate"
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614] focus:border-[#171614]"
            />
          </div>
        </div>

        {/* Publication & Curatorial Placement */}
        <div className="pt-4 border-t border-[#E6E0D6] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="event-status" className="block text-xs font-medium text-[#171614] mb-1.5">
              Publication Status
            </label>
            <select
              id="event-status"
              value={values.status}
              onChange={(e) =>
                updateField('status', e.target.value as EventFormValues['status'])
              }
              className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D4CEC2] text-sm text-[#171614]"
            >
              <option value="draft">Draft (Hidden from public)</option>
              <option value="published">Published (Visible in archive)</option>
            </select>
          </div>

          <label className="flex items-center gap-3 pt-5 text-sm text-[#171614] cursor-pointer">
            <input
              type="checkbox"
              checked={values.featured}
              onChange={(e) => updateField('featured', e.target.checked)}
              className="w-4 h-4 accent-[#171614]"
            />
            Feature on Homepage
          </label>

          <label className="flex items-center gap-3 pt-5 text-sm text-[#171614] cursor-pointer">
            <input
              type="checkbox"
              checked={values.historical}
              onChange={(e) => updateField('historical', e.target.checked)}
              className="w-4 h-4 accent-[#171614]"
            />
            Historical Vault Entry
          </label>
        </div>

        {/* Form Actions */}
        <div className="pt-5 border-t border-[#E6E0D6] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 border border-[#D4CEC2] text-sm text-[#5C574F] hover:text-[#171614] hover:border-[#171614] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#171614] text-[#F6F3EE] text-sm font-medium hover:bg-[#8C643C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : mode === 'create'
                ? 'Create Event'
                : 'Save Changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
