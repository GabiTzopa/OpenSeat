import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { TableListing } from '../types/openseat';
import {
  formatCountdownLabel,
  formatReliabilityLabel,
} from '../utils/tableHelpers';
import { SeatCircles } from './SeatCircles';

interface TableCardProps {
  table: TableListing;
  isOwnTable: boolean;
  distanceLabel?: string | null;
  onSkip?: () => void;
  onRequestSeat?: () => void;
  onManageOwnTable?: () => void;
  isDeck?: boolean;
}

export function TableCard({
  table,
  isOwnTable,
  distanceLabel,
  onSkip,
  onRequestSeat,
  onManageOwnTable,
  isDeck = false,
}: TableCardProps) {
  const [expanded, setExpanded] = useState(false);

  const countdown = formatCountdownLabel(table);

  // Max 1 understated badge per card
  const singleBadge = isOwnTable
    ? { label: 'Hosting · Your Table', tone: 'text-charcoal font-bold' }
    : table.plusOneWelcome
      ? { label: '+1 welcome', tone: 'text-terracotta-dark font-medium' }
      : table.isGroupFirst
        ? { label: 'Group-first', tone: 'text-charcoal-muted font-medium' }
        : null;

  return (
    <article className="flex h-full flex-col justify-between rounded-3xl border border-sand/70 bg-card p-6 sm:p-8">
      <div>
        {/* 1. Title + Time/Neighborhood + Distance + Countdown (with at most 1 subtle badge) */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium tracking-wide text-charcoal-muted">
            {table.dateTimeLabel} · {table.neighborhood}
            {distanceLabel ? ` · ${distanceLabel}` : ''} · {countdown}
          </p>
          {singleBadge && (
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 text-xs ${singleBadge.tone}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOwnTable
                    ? 'bg-charcoal'
                    : table.plusOneWelcome
                      ? 'bg-terracotta'
                      : 'bg-charcoal-muted'
                }`}
              />
              {singleBadge.label}
            </span>
          )}
        </div>

        <h2
          className={`mt-3 font-bold tracking-tight text-charcoal ${
            isDeck ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {table.title}
        </h2>

        {/* 2. SeatCircles + plain label */}
        <div className="mt-5 border-y border-sand/60 py-4">
          <SeatCircles table={table} />
        </div>

        {/* 3. Minimal Host Line + expandable detail */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="group flex w-full items-start gap-3.5 text-left"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: table.host.avatarColor }}
            >
              {table.host.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-charcoal">
                  {table.host.name}, {table.host.age}
                  {table.host.friendJoining
                    ? ` & ${table.host.friendJoining.name}`
                    : ''}
                </p>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-charcoal-muted transition-transform ${
                    expanded ? 'rotate-180' : ''
                  }`}
                />
              </div>
              <p
                className={`mt-1 text-sm leading-relaxed text-charcoal-muted ${
                  expanded ? '' : 'line-clamp-1'
                }`}
              >
                {table.host.vibeBio}
              </p>
            </div>
          </button>

          {expanded && (
            <div className="mt-3 space-y-1 pl-[54px] text-xs text-charcoal-muted">
              <p>{formatReliabilityLabel(table.host.reliability)}</p>
              <p>
                {table.venueHint && table.venueHint !== table.neighborhood
                  ? `${table.venueHint} · `
                  : ''}
                {table.publicVenue ? 'Public venue' : 'Private spot'} ·{' '}
                {table.category} · {table.intent}
                {table.instantClaim ? ' · Instant claim' : ''}
              </p>
              {table.icebreakerPrompt && (
                <p className="italic text-charcoal">
                  Icebreaker: &ldquo;{table.icebreakerPrompt}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Spacious Pill Actions */}
      <div className="mt-7 flex items-center gap-3">
        {isOwnTable ? (
          <>
            {isDeck && onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="rounded-full border border-sand px-5 py-3 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
              >
                Next table
              </button>
            )}
            <button
              type="button"
              onClick={onManageOwnTable}
              className="flex-1 rounded-full bg-charcoal px-6 py-3 text-sm font-bold text-cream transition-colors hover:bg-charcoal-surface"
            >
              Manage in My Tables
            </button>
          </>
        ) : (
          <>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="rounded-full border border-sand px-5 py-3 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
              >
                Skip
              </button>
            )}
            {onRequestSeat && (
              <button
                type="button"
                onClick={onRequestSeat}
                className="flex-1 rounded-full bg-terracotta px-6 py-3 text-sm font-bold text-white transition-all hover:bg-terracotta-dark active:scale-[0.98]"
              >
                {table.instantClaim ? 'Claim a seat' : 'Request a seat'}
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
