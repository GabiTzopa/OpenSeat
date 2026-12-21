import { useRef, useState, type PointerEvent } from 'react';
import { MapPin, SlidersHorizontal, X } from 'lucide-react';
import {
  useOpenSeat,
  type DiscoverFilter,
} from '../context/OpenSeatContext';
import {
  formatApproximateDistance,
  getDistanceKm,
  MANUAL_AREA_OPTIONS,
} from '../services/locationService';
import type { TableListing } from '../types/openseat';
import { FilterDrawer } from './FilterDrawer';
import { RequestSeatModal } from './RequestSeatModal';
import { TableCard } from './TableCard';

const FILTER_CHIPS: Array<{
  value: DiscoverFilter;
  label: string;
  ariaLabel?: string;
}> = [
  { value: 'All', label: 'All' },
  { value: 'Tonight', label: 'Tonight' },
  { value: 'Group-first', label: 'Group-first' },
  { value: '+1 Welcome', label: '+1', ariaLabel: '+1 Welcome' },
];

export function DiscoverView() {
  const {
    snapshot,
    discoverTables,
    discoverFilter,
    discoverMode,
    preferences,
    activePreferenceCount,
    location,
    userCoords,
    nearbyVenues,
    loadingVenues,
    skippedTableIds,
    setDiscoverFilter,
    setDiscoverMode,
    skipTable,
    resetSkipped,
    resetPreferences,
    requestGeolocation,
    setManualArea,
    dismissLocationPrompt,
    updatePreferences,
    setActiveTab,
  } = useOpenSeat();

  const [selectedTable, setSelectedTable] = useState<TableListing | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [customArea, setCustomArea] = useState('');
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef<number | null>(null);

  const currentUserId = snapshot?.profile.id;
  const topCard = discoverTables[0] ?? null;

  const getCardDistanceLabel = (table: TableListing): string | null => {
    if (!userCoords) return null;
    const km = getDistanceKm(userCoords, { lat: table.lat, lng: table.lng });
    return formatApproximateDistance(km, table.neighborhood, location);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a, select')) return;
    if (!Number.isFinite(e.clientX)) return;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events in tests without active pointerId
    }
    dragStartX.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (
      !isDragging ||
      dragStartX.current === null ||
      !Number.isFinite(e.clientX)
    ) {
      return;
    }
    setDragOffset(e.clientX - dragStartX.current);
  };

  const handlePointerEnd = (e?: PointerEvent<HTMLDivElement>) => {
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture?.(e.pointerId);
        }
      } catch {
        // Ignore synthetic events
      }
    }
    if (!isDragging || !topCard) {
      dragStartX.current = null;
      setIsDragging(false);
      setDragOffset(0);
      return;
    }

    const isOwn = topCard.host.id === currentUserId;
    if (dragOffset < -95) {
      skipTable(topCard.id);
    } else if (dragOffset > 95) {
      if (isOwn) {
        skipTable(topCard.id);
      } else {
        setSelectedTable(topCard);
      }
    }

    dragStartX.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  const hasFiltersActive =
    discoverFilter !== 'All' || activePreferenceCount > 0;

  return (
    <div className="space-y-6">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            Open Seats
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Real plans nearby. Request a seat to join.
          </p>
        </div>

        {/* Understated Deck | List Toggle */}
        <div
          role="group"
          aria-label="Discover view mode"
          className="inline-flex items-center gap-1 rounded-full bg-paper p-1"
        >
          <button
            type="button"
            onClick={() => setDiscoverMode('deck')}
            aria-pressed={discoverMode === 'deck'}
            className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
              discoverMode === 'deck'
                ? 'bg-card text-charcoal'
                : 'text-charcoal-muted hover:text-charcoal'
            }`}
          >
            Deck
          </button>
          <button
            type="button"
            onClick={() => setDiscoverMode('list')}
            aria-pressed={discoverMode === 'list'}
            className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
              discoverMode === 'list'
                ? 'bg-card text-charcoal'
                : 'text-charcoal-muted hover:text-charcoal'
            }`}
          >
            List
          </button>
        </div>
      </div>

      {/* Calm Optional Location Banner (when not yet granted/set) */}
      {!userCoords && !location.dismissedPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand/70 bg-card/80 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={location.status === 'requesting'}
              onClick={() => void requestGeolocation()}
              className="inline-flex items-center gap-1.5 font-semibold text-charcoal transition-colors hover:text-terracotta-dark disabled:opacity-60"
            >
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              <span>
                {location.status === 'requesting'
                  ? 'Finding your area...'
                  : '📍 Use my location to see nearest Tables'}
              </span>
            </button>

            <span className="text-sand">·</span>

            {!showAreaPicker ? (
              <button
                type="button"
                onClick={() => setShowAreaPicker(true)}
                className="font-medium text-charcoal-muted hover:text-charcoal"
              >
                Pick neighborhood
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Choose neighborhood manually"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      void setManualArea(e.target.value);
                      setShowAreaPicker(false);
                    }
                  }}
                  className="rounded-full border border-sand bg-cream px-2.5 py-1 text-xs font-medium text-charcoal focus:border-terracotta focus:outline-none"
                >
                  <option value="" disabled>
                    Select area...
                  </option>
                  {MANUAL_AREA_OPTIONS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (customArea.trim()) {
                      void setManualArea(customArea.trim());
                      setCustomArea('');
                      setShowAreaPicker(false);
                    }
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={customArea}
                    onChange={(e) => setCustomArea(e.target.value)}
                    placeholder="Or type city/area"
                    aria-label="Type custom city or area"
                    className="w-32 rounded-full border border-sand bg-cream px-2.5 py-1 text-xs text-charcoal focus:border-terracotta focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-charcoal px-2.5 py-1 text-[11px] font-semibold text-cream"
                  >
                    Set
                  </button>
                </form>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void dismissLocationPrompt()}
            aria-label="Dismiss location prompt"
            className="rounded-full p-1 text-charcoal-muted hover:bg-paper hover:text-charcoal"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {!userCoords && location.errorMessage && (
        <p className="text-xs text-charcoal-muted">
          {location.errorMessage}
        </p>
      )}

      {/* Subtle Active Location + Quick Sort Indicator */}
      {userCoords && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-terracotta" />
            {location.status === 'granted'
              ? loadingVenues
                ? 'Finding nearby cafés & spots...'
                : nearbyVenues.length > 0
                  ? `Showing ${nearbyVenues.length} local spots · © OpenStreetMap contributors`
                  : 'Showing approximate distance from your location'
              : `Showing distances near ${location.manualArea}`}
          </span>

          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void updatePreferences({
                  sortBy:
                    preferences.sortBy === 'Nearest' ? 'Soonest' : 'Nearest',
                })
              }
              className="font-semibold text-charcoal hover:text-terracotta-dark"
            >
              Sort: {preferences.sortBy}
            </button>
          </div>
        </div>
      )}

      {/* Single-line Filter Chips + Filters Button */}
      <div className="flex items-center justify-between gap-3 border-b border-sand/70 pb-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          {FILTER_CHIPS.map((chip) => {
            const active = discoverFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                aria-label={chip.ariaLabel}
                onClick={() => setDiscoverFilter(chip.value)}
                aria-pressed={active}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-charcoal text-cream'
                    : 'text-charcoal-muted hover:bg-paper hover:text-charcoal'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sand bg-card px-3.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-paper sm:text-sm"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-terracotta" />
          <span>Filters</span>
          {activePreferenceCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
              {activePreferenceCount}
            </span>
          )}
        </button>
      </div>

      {/* Empty State */}
      {discoverTables.length === 0 ? (
        <div className="rounded-3xl border border-sand/70 bg-card px-6 py-12 text-center sm:px-10">
          <h2 className="text-lg font-bold text-charcoal">
            No Tables match those filters yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-muted">
            Widen your distance or filters, bring back skipped tables, or open a Table of your own.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {hasFiltersActive && (
              <button
                type="button"
                onClick={() => void resetPreferences()}
                className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark"
              >
                Clear filters
              </button>
            )}
            {skippedTableIds.length > 0 && (
              <button
                type="button"
                onClick={resetSkipped}
                className="rounded-full border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                Reset skipped tables
              </button>
            )}
            {!hasFiltersActive && skippedTableIds.length === 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('host')}
                className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark"
              >
                Host a table
              </button>
            )}
          </div>
        </div>
      ) : discoverMode === 'deck' && topCard ? (
        /* Deck Mode */
        <div className="mx-auto max-w-lg pt-2">
          <div className="relative">
            {discoverTables.length > 1 && (
              <div
                aria-hidden="true"
                className="absolute inset-x-4 -bottom-2.5 top-3 rounded-3xl border border-sand/50 bg-paper/70"
              />
            )}

            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerLeave={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              style={{
                transform: `translateX(${dragOffset}px) rotate(${dragOffset * 0.03}deg)`,
                transition: isDragging ? 'none' : 'transform 220ms ease-out',
              }}
              className="relative touch-pan-y select-none"
            >
              {Math.abs(dragOffset) > 35 && (
                <div
                  className={`pointer-events-none absolute top-5 z-10 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${
                    dragOffset > 0
                      ? 'left-5 bg-terracotta text-white'
                      : 'right-5 bg-charcoal text-cream'
                  }`}
                >
                  {dragOffset > 0
                    ? topCard.host.id === currentUserId
                      ? 'Next table'
                      : 'Pull up a chair'
                    : 'Skip'}
                </div>
              )}

              <TableCard
                table={topCard}
                isDeck
                distanceLabel={getCardDistanceLabel(topCard)}
                isOwnTable={topCard.host.id === currentUserId}
                onSkip={() => skipTable(topCard.id)}
                onRequestSeat={() => setSelectedTable(topCard)}
                onManageOwnTable={() => setActiveTab('tables')}
              />
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-charcoal-muted">
            {discoverTables.length - 1} more in queue
          </p>
        </div>
      ) : (
        /* List Mode */
        <div className="grid gap-6 md:grid-cols-2">
          {discoverTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              distanceLabel={getCardDistanceLabel(table)}
              isOwnTable={table.host.id === currentUserId}
              onSkip={() => skipTable(table.id)}
              onRequestSeat={() => setSelectedTable(table)}
              onManageOwnTable={() => setActiveTab('tables')}
            />
          ))}
        </div>
      )}

      <RequestSeatModal
        table={selectedTable}
        onClose={() => setSelectedTable(null)}
      />
      <FilterDrawer open={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </div>
  );
}
