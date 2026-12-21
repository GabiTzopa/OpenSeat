import type { TableListing } from '../types/openseat';

export function SeatCircles({ table }: { table: TableListing }) {
  const filledParticipants = table.participants.reduce(
    (acc, p) => acc + 1 + (p.plusOne ? 1 : 0),
    0,
  );
  const openCount = Math.max(0, table.openSeatsRemaining);
  const totalCount = filledParticipants + openCount;

  return (
    <div className="flex items-center gap-3">
      <div
        className="flex items-center gap-1.5"
        aria-label={`${filledParticipants} seated, ${openCount} open`}
      >
        {Array.from({ length: Math.min(filledParticipants, 6) }).map((_, i) => (
          <span
            key={`filled-${i}`}
            className="h-3 w-3 rounded-full bg-charcoal"
            title="Seated"
          />
        ))}
        {Array.from({ length: openCount }).map((_, i) => (
          <span
            key={`open-${i}`}
            className="open-seat-glow h-3.5 w-3.5 rounded-full border-2 border-terracotta bg-card"
            title="Open Seat"
          />
        ))}
      </div>
      <span className="text-sm font-semibold text-charcoal">
        {openCount} of {totalCount} {totalCount === 1 ? 'seat' : 'seats'} open
      </span>
    </div>
  );
}
