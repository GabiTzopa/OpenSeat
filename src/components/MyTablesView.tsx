import {
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Plus,
  UserPlus,
  X,
} from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type { SeatStatus } from '../types/openseat';
import { TableChatDrawer } from './TableChatDrawer';

function StatusPill({ status }: { status: SeatStatus }) {
  if (status === 'Seated') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-xs font-bold text-sage">
        <span className="h-1.5 w-1.5 rounded-full bg-sage" />
        Seated · You&apos;re in
      </span>
    );
  }
  if (status === 'Claimed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft px-3 py-1 text-xs font-bold text-terracotta-dark">
        <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
        Claimed
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-xs font-bold text-amber-warm">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-warm" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-sand-soft px-3 py-1 text-xs font-bold text-charcoal-muted">
      Declined
    </span>
  );
}

export function MyTablesView() {
  const {
    snapshot,
    respondToRequest,
    openTableChat,
    setActiveTab,
  } = useOpenSeat();

  if (!snapshot) return null;

  const currentUserId = snapshot.profile.id;

  const handleDecision = async (
    requestId: string,
    decision: 'Seated' | 'Declined',
  ) => {
    try {
      await respondToRequest(requestId, decision);
    } catch {
      // Keep UI responsive; service validation errors are non-fatal here
    }
  };

  const hostedTables = snapshot.tables.filter(
    (t) => t.host.id === currentUserId,
  );

  const myRequests = snapshot.requests.filter(
    (r) => r.requesterId === currentUserId && r.status !== 'Declined',
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            My Tables
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Track requested seats, accept guests at your tables, and open chat once Seated.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('host')}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-terracotta px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-terracotta-dark sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Host a table</span>
        </button>
      </div>

      {/* Tables Requested / Attending */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal-muted">
            Seats you requested ({myRequests.length})
          </h2>
        </div>

        {myRequests.length === 0 ? (
          <div className="rounded-3xl border border-sand bg-card p-6 text-center text-sm text-charcoal-muted">
            No active seat requests yet. Explore Open Seats to pull up a chair.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myRequests.map((req) => {
              const table = snapshot.tables.find((t) => t.id === req.tableId);
              if (!table) return null;
              const isSeated = req.status === 'Seated';

              return (
                <article
                  key={req.id}
                  onClick={() => {
                    if (isSeated) openTableChat(table.id);
                  }}
                  onKeyDown={(e) => {
                    if (isSeated && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      openTableChat(table.id);
                    }
                  }}
                  tabIndex={isSeated ? 0 : undefined}
                  role={isSeated ? 'button' : undefined}
                  className={`rounded-3xl border bg-card p-5 shadow-xs transition-all ${
                    isSeated
                      ? 'cursor-pointer border-sage/35 hover:border-sage hover:shadow-md'
                      : 'border-sand'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <StatusPill status={req.status} />
                    <span className="text-xs font-semibold text-charcoal-muted">
                      {table.vibe}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-charcoal">
                    {table.title}
                  </h3>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-charcoal-muted">
                    <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                      <Clock className="h-3.5 w-3.5 text-terracotta" />
                      {table.dateTimeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {table.neighborhood}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-charcoal-muted">
                    Hosted by <strong className="text-charcoal">{table.host.name}</strong>
                    {req.bringingPlusOne ? ` · Bringing ${req.bringingPlusOne} (+1)` : ''}
                  </p>

                  {req.note && (
                    <p className="mt-2 rounded-xl bg-paper/70 px-3 py-2 text-xs italic text-charcoal-muted">
                      &ldquo;{req.note}&rdquo;
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-sand-soft pt-3">
                    {isSeated ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sage">
                        <MessageCircle className="h-4 w-4" />
                        Open Table Group Chat
                      </span>
                    ) : req.status === 'Claimed' ? (
                      <span className="text-xs text-charcoal-muted">
                        Spot held — chat unlocks once host marks Seated
                      </span>
                    ) : (
                      <span className="text-xs text-charcoal-muted">
                        Waiting on {table.host.name}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Tables You Are Hosting */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal-muted">
          Tables you&apos;re hosting ({hostedTables.length})
        </h2>

        {hostedTables.length === 0 ? (
          <div className="rounded-3xl border border-sand bg-card p-6 text-center text-sm text-charcoal-muted">
            You haven&apos;t opened a table yet. Tap Host (+) to post one.
          </div>
        ) : (
          <div className="space-y-5">
            {hostedTables.map((table) => {
              const incomingActionable = snapshot.requests.filter(
                (r) =>
                  r.tableId === table.id &&
                  r.requesterId !== currentUserId &&
                  (r.status === 'Pending' || r.status === 'Claimed'),
              );
              const seatedGuests = table.participants.filter(
                (p) => p.role === 'guest',
              );

              return (
                <div
                  key={table.id}
                  className="rounded-3xl border border-sand bg-card p-5 shadow-xs sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-charcoal px-3 py-0.5 text-xs font-bold text-cream">
                          Hosting
                        </span>
                        <span className="rounded-full bg-terracotta-soft px-3 py-0.5 text-xs font-bold text-terracotta-dark">
                          {table.openSeatsRemaining === 0
                            ? 'Table full'
                            : `${table.openSeatsRemaining} open ${
                                table.openSeatsRemaining === 1 ? 'seat' : 'seats'
                              } left`}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-xl font-bold text-charcoal">
                        {table.title}
                      </h3>
                      <p className="mt-1 text-xs text-charcoal-muted">
                        {table.dateTimeLabel} · {table.neighborhood} ({table.venueHint})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openTableChat(table.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-cream px-3.5 py-2 text-xs font-bold text-charcoal transition-colors hover:bg-paper"
                    >
                      <MessageCircle className="h-4 w-4 text-terracotta" />
                      <span>Open Table Chat</span>
                    </button>
                  </div>

                  {/* Seated Guests Summary */}
                  {seatedGuests.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-charcoal-muted">
                        Seated:
                      </span>
                      {seatedGuests.map((guest) => (
                        <span
                          key={guest.id}
                          className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2.5 py-1 text-xs font-bold text-sage"
                        >
                          {guest.name}
                          {guest.plusOne ? ` + ${guest.plusOne}` : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Incoming Requests */}
                  <div className="mt-5 space-y-3 border-t border-sand-soft pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                      Incoming seat requests ({incomingActionable.length})
                    </p>

                    {incomingActionable.length === 0 ? (
                      <p className="text-xs text-charcoal-muted">
                        No pending requests right now.
                      </p>
                    ) : (
                      incomingActionable.map((req) => {
                        const notEnoughSeats =
                          req.status !== 'Claimed' &&
                          table.openSeatsRemaining < req.seatsRequested;

                        return (
                          <div
                            key={req.id}
                            data-request-card={req.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-cream/70 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: req.avatarColor }}
                              >
                                {req.avatarInitials}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-bold text-charcoal">
                                    {req.requesterName}, {req.requesterAge}
                                  </p>
                                  {req.status === 'Claimed' && (
                                    <span className="rounded-full bg-terracotta-soft px-2 py-0.5 text-[11px] font-bold text-terracotta-dark">
                                      Claimed
                                    </span>
                                  )}
                                  {req.bringingPlusOne && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2 py-0.5 text-[11px] font-bold text-terracotta-dark">
                                      <UserPlus className="h-3 w-3" />
                                      +1 {req.bringingPlusOne} (2 seats)
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-charcoal-muted">
                                  {req.requesterVibe}
                                </p>
                                {req.note && (
                                  <p className="mt-1.5 text-xs font-medium italic text-charcoal">
                                    &ldquo;{req.note}&rdquo;
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDecision(req.id, 'Declined')
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-sand bg-card px-3 py-2 text-xs font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Decline</span>
                              </button>
                              <button
                                type="button"
                                disabled={notEnoughSeats}
                                onClick={() =>
                                  void handleDecision(req.id, 'Seated')
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-sage px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>
                                  {notEnoughSeats
                                    ? 'Not enough seats'
                                    : req.status === 'Claimed'
                                      ? 'Confirm Seated'
                                      : 'Accept'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <TableChatDrawer />
    </div>
  );
}
