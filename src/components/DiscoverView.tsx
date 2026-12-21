import { useRef, useState, type PointerEvent } from 'react';
import { Layers, LayoutGrid, Plus, RotateCcw } from 'lucide-react';
import {
  useOpenSeat,
  type DiscoverFilter,
} from '../context/OpenSeatContext';
import type { TableListing } from '../types/openseat';
import { RequestSeatModal } from './RequestSeatModal';
import { TableCard } from './TableCard';

const FILTER_CHIPS: DiscoverFilter[] = [
  'All',
  'Tonight',
  'Group-first',
  '+1 Welcome',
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
    if (!isDragging || dragStartX.current === null || !Number.isFinite(e.clientX)) {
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            Open Seats Nearby
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Pull up a chair at a real plan—no small-talk auditions.
          </p>
        </div>

        {/* Segmented Deck | List Toggle */}
        <div
          role="group"
          aria-label="Discover view mode"
          className="inline-flex rounded-2xl border border-sand bg-card p-1 shadow-2xs"
        >
          <button
            type="button"
            onClick={() => setDiscoverMode('deck')}
            aria-pressed={discoverMode === 'deck'}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              discoverMode === 'deck'
                ? 'bg-charcoal text-cream'
                : 'text-charcoal-muted hover:text-charcoal'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Deck</span>
          </button>
          <button
            type="button"
            onClick={() => setDiscoverMode('list')}
            aria-pressed={discoverMode === 'list'}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              discoverMode === 'list'
                ? 'bg-charcoal text-cream'
                : 'text-charcoal-muted hover:text-charcoal'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Quick Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_CHIPS.map((chip) => {
            const active = discoverFilter === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setDiscoverFilter(chip)}
                aria-pressed={active}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                  active
                    ? 'bg-terracotta text-white shadow-xs'
                    : 'border border-sand bg-card text-charcoal-muted hover:border-terracotta/40 hover:text-charcoal'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-semibold text-charcoal-muted">
          {discoverTables.length}{' '}
          {discoverTables.length === 1 ? 'table open' : 'tables open'}
        </span>
      </div>

      {/* Empty State */}
      {discoverTables.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-card p-8 text-center shadow-xs sm:p-12">
          <h2 className="text-lg font-bold text-charcoal">
            No open tables match &ldquo;{discoverFilter}&rdquo; right now
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-muted">
            Bring back tables you skipped, switch filters, or open a table of your own for tonight.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {skippedTableIds.length > 0 && (
              <button
                type="button"
                onClick={resetSkipped}
                className="inline-flex items-center gap-2 rounded-2xl border border-sand bg-cream px-4 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset skipped tables</span>
              </button>
            )}
            {discoverFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setDiscoverFilter('All')}
                className="rounded-2xl border border-sand bg-cream px-4 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                Show all tables
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('host')}
              className="inline-flex items-center gap-2 rounded-2xl bg-terracotta px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-terracotta-dark"
            >
              <Plus className="h-4 w-4" />
              <span>Host a table</span>
            </button>
          </div>
        </div>
      ) : discoverMode === 'deck' && topCard ? (
        /* Deck Mode */
        <div className="mx-auto max-w-xl">
          <div className="relative">
            {/* Subtle stacked card backing */}
            {discoverTables.length > 1 && (
              <div
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-2.5 top-3 rounded-3xl border border-sand bg-paper/80"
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
              {/* Swipe direction badge */}
              {Math.abs(dragOffset) > 35 && (
                <div
                  className={`pointer-events-none absolute top-5 z-10 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider shadow-sm ${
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

          <p className="mt-5 text-center text-xs text-charcoal-muted">
            Swipe right to request a seat, swipe left to skip ·{' '}
            {discoverTables.length - 1} more in queue
          </p>
        </div>
      ) : (
        /* List Mode */
        <div className="grid gap-5 md:grid-cols-2">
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
