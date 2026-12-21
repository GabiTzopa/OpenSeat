import { useRef, useState, type PointerEvent } from 'react';
import {
  useOpenSeat,
  type DiscoverFilter,
} from '../context/OpenSeatContext';
import type { TableListing } from '../types/openseat';
import { RequestSeatModal } from './RequestSeatModal';
import { TableCard } from './TableCard';

const FILTER_CHIPS: Array<{ value: DiscoverFilter; label: string; ariaLabel?: string }> = [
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
    skippedTableIds,
    setDiscoverFilter,
    setDiscoverMode,
    skipTable,
    resetSkipped,
    setActiveTab,
  } = useOpenSeat();

  const [selectedTable, setSelectedTable] = useState<TableListing | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef<number | null>(null);

  const currentUserId = snapshot?.profile.id;
  const topCard = discoverTables[0] ?? null;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a')) return;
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

  return (
    <div className="space-y-8">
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

      {/* Single-line Filter Chips */}
      <div className="flex items-center justify-between gap-4 border-b border-sand/70 pb-4">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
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

        <span className="hidden shrink-0 text-xs font-medium text-charcoal-muted sm:inline">
          {discoverTables.length} open
        </span>
      </div>

      {/* Empty State */}
      {discoverTables.length === 0 ? (
        <div className="rounded-3xl border border-sand/70 bg-card px-6 py-12 text-center sm:px-10">
          <h2 className="text-lg font-bold text-charcoal">
            No open tables match &ldquo;{discoverFilter}&rdquo;
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-muted">
            Bring back skipped tables, switch filters, or open a table of your own.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {skippedTableIds.length > 0 && (
              <button
                type="button"
                onClick={resetSkipped}
                className="rounded-full border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                Reset skipped tables
              </button>
            )}
            {discoverFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setDiscoverFilter('All')}
                className="rounded-full border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                Show all tables
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('host')}
              className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark"
            >
              Host a table
            </button>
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
    </div>
  );
}
