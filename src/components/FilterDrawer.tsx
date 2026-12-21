import { useEffect, useMemo, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type {
  DiscoverPreferences,
  DiscoverSortBy,
  FilterDistanceRadius,
  FilterGroupFormat,
  FilterIntent,
  FilterTiming,
  TableCategory,
} from '../types/openseat';
import {
  applyDiscoverFiltersAndSort,
  DEFAULT_DISCOVER_PREFERENCES,
} from '../utils/tableHelpers';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
}

const DISTANCE_OPTIONS: FilterDistanceRadius[] = [
  '2 km',
  '5 km',
  '10 km',
  '25 km+',
  'Any',
];

const INTENT_OPTIONS: FilterIntent[] = [
  'All',
  'Dating / 1-on-1',
  'Friends & Group Hangouts',
  'Either — Open to vibe',
];

const CATEGORY_OPTIONS: TableCategory[] = [
  'Coffee & Café',
  'Active / Sports',
  'Food & Drinks',
  'Games & Trivia',
  'Music & Events',
  'Chill Walk',
];

const GROUP_OPTIONS: FilterGroupFormat[] = [
  'Any',
  '1-on-1',
  'Small group (3–4)',
  'Larger group (5+)',
  '+1 Welcome only',
];

const TIMING_OPTIONS: FilterTiming[] = [
  'Any time',
  'Tonight',
  'Tomorrow',
  'This weekend',
];

const SORT_OPTIONS: DiscoverSortBy[] = [
  'Nearest',
  'Soonest',
  'Most open seats',
];

export function FilterDrawer({ open, onClose }: FilterDrawerProps) {
  const {
    snapshot,
    discoverFilter,
    skippedTableIds,
    preferences,
    userCoords,
    location,
    updatePreferences,
    resetPreferences,
    requestGeolocation,
  } = useOpenSeat();

  const [draft, setDraft] = useState<DiscoverPreferences>(preferences);

  useEffect(() => {
    if (open) {
      setDraft(preferences);
    }
  }, [open, preferences]);

  const previewCount = useMemo(() => {
    if (!snapshot) return 0;
    const activeRequestedTableIds = new Set(
      snapshot.requests
        .filter(
          (r) =>
            r.requesterId === snapshot.profile.id && r.status !== 'Declined',
        )
        .map((r) => r.tableId),
    );
    return applyDiscoverFiltersAndSort(snapshot.tables, {
      quickFilter: discoverFilter,
      preferences: draft,
      userCoords,
      skippedTableIds,
      activeRequestedTableIds,
    }).length;
  }, [discoverFilter, draft, skippedTableIds, snapshot, userCoords]);

  if (!open) return null;

  const toggleCategory = (cat: TableCategory) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const handleApply = async () => {
    await updatePreferences(draft);
    onClose();
  };

  const handleReset = async () => {
    setDraft({ ...DEFAULT_DISCOVER_PREFERENCES });
    await resetPreferences();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-xs sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Preferences & Filters"
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-sand bg-card shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand/70 bg-cream px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-charcoal">
              Preferences &amp; Filters
            </h2>
            <p className="text-xs text-charcoal-muted">
              Saved automatically for your next visit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="rounded-full p-1.5 text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Filter Sections */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* 1. Distance Radius */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                Distance radius
              </span>
              {!userCoords ? (
                <button
                  type="button"
                  onClick={() => void requestGeolocation()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:underline"
                >
                  <MapPin className="h-3 w-3" />
                  <span>Use my location</span>
                </button>
              ) : (
                <span className="text-xs text-charcoal-muted">
                  {location.status === 'granted'
                    ? 'From your location'
                    : `Near ${location.manualArea}`}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {DISTANCE_OPTIONS.map((radius) => {
                const active = draft.distanceRadius === radius;
                return (
                  <button
                    key={radius}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, distanceRadius: radius }))
                    }
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-charcoal text-cream'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {radius}
                  </button>
                );
              })}
            </div>
            {!userCoords && draft.distanceRadius !== 'Any' && (
              <p className="text-xs text-charcoal-muted">
                Enable location or pick a neighborhood in Discover/Profile to apply distance filtering.
              </p>
            )}
          </section>

          {/* 2. Looking For (Intent) */}
          <section className="space-y-3 border-t border-sand/60 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Looking for
            </span>
            <div className="flex flex-wrap gap-2">
              {INTENT_OPTIONS.map((intent) => {
                const active = draft.intent === intent;
                return (
                  <button
                    key={intent}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, intent }))}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-charcoal text-cream'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {intent}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Table Vibe / Category */}
          <section className="space-y-3 border-t border-sand/60 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Table vibe / category
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((cat) => {
                const active = draft.categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-terracotta text-white'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Group Size / Format */}
          <section className="space-y-3 border-t border-sand/60 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Group size / format
            </span>
            <div className="flex flex-wrap gap-2">
              {GROUP_OPTIONS.map((format) => {
                const active = draft.groupFormat === format;
                return (
                  <button
                    key={format}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, groupFormat: format }))
                    }
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-charcoal text-cream'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {format}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Timing */}
          <section className="space-y-3 border-t border-sand/60 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Timing
            </span>
            <div className="flex flex-wrap gap-2">
              {TIMING_OPTIONS.map((timing) => {
                const active = draft.timing === timing;
                return (
                  <button
                    key={timing}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, timing }))}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-charcoal text-cream'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {timing}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6. Sort By */}
          <section className="space-y-3 border-t border-sand/60 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Sort by
            </span>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((sort) => {
                const active = draft.sortBy === sort;
                return (
                  <button
                    key={sort}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, sortBy: sort }))}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-terracotta-soft text-terracotta-dark font-bold'
                        : 'bg-paper text-charcoal-muted hover:text-charcoal'
                    }`}
                  >
                    {sort}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-sand/70 bg-cream px-6 py-4">
          <button
            type="button"
            onClick={() => void handleReset()}
            className="rounded-full border border-sand px-5 py-2.5 text-xs font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal sm:text-sm"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={() => void handleApply()}
            className="rounded-full bg-terracotta px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-terracotta-dark sm:text-sm"
          >
            Show {previewCount} {previewCount === 1 ? 'Table' : 'Tables'}
          </button>
        </div>
      </div>
    </div>
  );
}
