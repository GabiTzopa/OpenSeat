import { Clock, MapPin, Sparkles, UserPlus, Users, X, Armchair } from 'lucide-react';
import type { TableListing } from '../types/openseat';
import { SeatCircles } from './SeatCircles';

interface TableCardProps {
  table: TableListing;
  isOwnTable: boolean;
  onSkip?: () => void;
  onRequestSeat?: () => void;
  onManageOwnTable?: () => void;
  isDeck?: boolean;
}

export function TableCard({
  table,
  isOwnTable,
  onSkip,
  onRequestSeat,
  onManageOwnTable,
  isDeck = false,
}: TableCardProps) {
  const seatLabel = `${table.openSeatsRemaining} open ${
    table.openSeatsRemaining === 1 ? 'seat' : 'seats'
  }`;

  return (
    <article className="flex h-full flex-col justify-between rounded-3xl border border-sand bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
      <div>
        {/* Top Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-sand-soft px-3 py-1 text-xs font-semibold text-charcoal">
              {table.vibe}
            </span>
            {table.isGroupFirst && (
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-charcoal-muted">
                <Users className="h-3 w-3" />
                Group-first
              </span>
            )}
            {table.plusOneWelcome && (
              <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2.5 py-1 text-xs font-semibold text-terracotta-dark">
                <UserPlus className="h-3 w-3" />
                +1 welcome
              </span>
            )}
            {table.instantClaim && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2.5 py-1 text-xs font-semibold text-sage">
                <Sparkles className="h-3 w-3" />
                Instant claim
              </span>
            )}
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
              isOwnTable
                ? 'bg-charcoal text-cream'
                : 'bg-terracotta-soft text-terracotta-dark'
            }`}
          >
            {isOwnTable ? 'Hosting · Your Table' : seatLabel}
          </span>
        </div>

        {/* Title & Time/Neighborhood */}
        <h2
          className={`mt-4 font-bold tracking-tight text-charcoal ${
            isDeck ? 'text-2xl sm:text-3xl' : 'text-xl'
          }`}
        >
          {table.title}
        </h2>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-charcoal-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
            <Clock className="h-4 w-4 text-terracotta" />
            {table.dateTimeLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-charcoal-muted" />
            {table.neighborhood} · {table.venueHint}
          </span>
        </div>

        {/* Visual Open Seat Strip */}
        <div className="mt-4 rounded-2xl border border-sand-soft bg-cream/70 px-4 py-3">
          <SeatCircles table={table} />
        </div>

        {/* Host Preview */}
        <div className="mt-4 flex items-start gap-3.5 rounded-2xl bg-paper/60 p-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-xs"
            style={{ backgroundColor: table.host.avatarColor }}
          >
            {table.host.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-charcoal">
                {table.host.name}, {table.host.age}
              </p>
              {table.host.friendJoining && (
                <span className="rounded-full border border-sand bg-card px-2 py-0.5 text-[11px] font-semibold text-charcoal-muted">
                  {table.host.friendJoining.note}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
              {table.host.vibeBio}
            </p>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <div className="mt-5 flex items-center gap-3 border-t border-sand-soft pt-4">
        {isOwnTable ? (
          <>
            {isDeck && onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-sand bg-cream px-4 py-3 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
              >
                Next table
              </button>
            )}
            <button
              type="button"
              onClick={onManageOwnTable}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-charcoal px-4 py-3 text-sm font-bold text-cream transition-colors hover:bg-charcoal-surface"
            >
              <Armchair className="h-4 w-4" />
              <span>Manage in My Tables</span>
            </button>
          </>
        ) : (
          <>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-sand bg-cream px-4 py-3 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
              >
                <X className="h-4 w-4" />
                <span>Skip</span>
              </button>
            )}
            {onRequestSeat && (
              <button
                type="button"
                onClick={onRequestSeat}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-terracotta px-4 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98]"
              >
                <span>
                  {table.instantClaim ? 'Claim a seat' : 'Request a seat'}
                </span>
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
