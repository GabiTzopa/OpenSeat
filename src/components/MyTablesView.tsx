import { useState } from 'react';
import { Coffee, MessageCircle } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type { SeatStatus, TableListing } from '../types/openseat';
import { formatReliabilityLabel, isTableExpired } from '../utils/tableHelpers';
import { NextRoundModal } from './NextRoundModal';
import { TableChatDrawer } from './TableChatDrawer';

type TablesSubTab = 'attending' | 'hosting';

function StatusIndicator({ status }: { status: SeatStatus }) {
  if (status === 'Seated') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-bold text-sage">
        <span className="h-2 w-2 rounded-full bg-sage" />
        <span>Seated · You&apos;re in</span>
        <span className="font-normal text-charcoal-muted">(chat unlocked)</span>
      </span>
    );
  }
  if (status === 'Claimed') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-bold text-terracotta-dark">
        <span className="h-2 w-2 rounded-full bg-terracotta" />
        <span>Claimed</span>
        <span className="font-normal text-charcoal-muted">
          (seat held / accepted)
        </span>
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-warm">
        <span className="h-2 w-2 rounded-full bg-amber-warm" />
        <span>Pending</span>
        <span className="font-normal text-charcoal-muted">
          (waiting for host)
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-charcoal-muted">
      <span className="h-2 w-2 rounded-full bg-sand" />
      <span>Declined</span>
    </span>
  );
}

export function MyTablesView() {
  const {
    snapshot,
    respondToRequest,
    markAttendance,
    openTableChat,
    setActiveTab,
  } = useOpenSeat();

  const [subTab, setSubTab] = useState<TablesSubTab>('attending');
  const [nextRoundTable, setNextRoundTable] = useState<TableListing | null>(
    null,
  );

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
    (t) => t.host.id === currentUserId && !t.isPrivateOneOnOne,
  );

  const myRequests = snapshot.requests.filter(
    (r) => r.requesterId === currentUserId && r.status !== 'Declined',
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          My Tables
        </h1>

        <button
          type="button"
          onClick={() => setActiveTab('host')}
          className="rounded-full bg-terracotta px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-terracotta-dark sm:text-sm"
        >
          Host a table
        </button>
      </div>

      {/* Attending | Hosting Clean Tab Toggle */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="My Tables sections"
          className="flex items-center gap-6 border-b border-sand/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'attending'}
            onClick={() => setSubTab('attending')}
            className={`border-b-2 pb-3 text-sm font-semibold transition-colors ${
              subTab === 'attending'
                ? 'border-terracotta text-charcoal'
                : 'border-transparent text-charcoal-muted hover:text-charcoal'
            }`}
          >
            Attending ({myRequests.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'hosting'}
            onClick={() => setSubTab('hosting')}
            className={`border-b-2 pb-3 text-sm font-semibold transition-colors ${
              subTab === 'hosting'
                ? 'border-terracotta text-charcoal'
                : 'border-transparent text-charcoal-muted hover:text-charcoal'
            }`}
          >
            Hosting ({hostedTables.length})
          </button>
        </div>

        <p className="text-xs text-charcoal-muted">
          {subTab === 'attending'
            ? 'Tables you asked to join'
            : 'Plans you posted — accept requests to seat people'}
        </p>
      </div>

      {/* Attending Tab */}
      {subTab === 'attending' && (
        <section className="space-y-5">
          {myRequests.length === 0 ? (
            <div className="rounded-3xl border border-sand/70 bg-card px-6 py-10 text-center text-sm text-charcoal-muted">
              No active seat requests yet. Explore Open Seats to pull up a chair.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {myRequests.map((req) => {
                const table = snapshot.tables.find((t) => t.id === req.tableId);
                if (!table) return null;
                const isSeated = req.status === 'Seated';
                const ended = isTableExpired(table);
                const picksDone =
                  (snapshot.nextRoundPicksByTable[table.id]?.length ?? 0) > 0;

                return (
                  <article
                    key={req.id}
                    onClick={() => {
                      if (ended && isSeated) {
                        setNextRoundTable(table);
                      } else if (isSeated) {
                        openTableChat(table.id);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (isSeated && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        if (ended) {
                          setNextRoundTable(table);
                        } else {
                          openTableChat(table.id);
                        }
                      }
                    }}
                    tabIndex={isSeated ? 0 : undefined}
                    role={isSeated ? 'button' : undefined}
                    className={`rounded-3xl border bg-card p-6 transition-colors ${
                      isSeated
                        ? 'cursor-pointer border-sage/35 hover:border-sage'
                        : 'border-sand/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {ended && isSeated ? (
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-terracotta-dark">
                          <span className="h-2 w-2 rounded-full bg-terracotta" />
                          <span>Ended · Next Round open</span>
                        </span>
                      ) : (
                        <StatusIndicator status={req.status} />
                      )}
                      <span className="shrink-0 whitespace-nowrap text-xs text-charcoal-muted">
                        {table.dateTimeLabel}
                      </span>
                    </div>

                    <h2 className="mt-3 text-lg font-bold text-charcoal">
                      {table.title}
                    </h2>

                    <p className="mt-1 text-xs text-charcoal-muted">
                      {table.neighborhood} ·{' '}
                      {table.isPrivateOneOnOne
                        ? 'Mutual 1-on-1 Table'
                        : `Hosted by ${table.host.name}`}
                      {req.bringingPlusOne ? ` · +1 ${req.bringingPlusOne}` : ''}
                    </p>

                    {req.note && (
                      <p className="mt-3 text-xs italic text-charcoal-muted">
                        &ldquo;{req.note}&rdquo;
                      </p>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-sand/60 pt-3.5">
                      {ended && isSeated ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-terracotta-dark">
                            <Coffee className="h-3.5 w-3.5" />
                            {picksDone
                              ? 'Update Next Round picks'
                              : 'Next Round check-in'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTableChat(table.id);
                            }}
                            className="text-xs font-semibold text-charcoal-muted hover:text-charcoal"
                          >
                            View chat
                          </button>
                        </>
                      ) : isSeated ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sage">
                          <MessageCircle className="h-3.5 w-3.5" />
                          Open Table Group Chat
                        </span>
                      ) : req.status === 'Claimed' ? (
                        <span className="text-xs text-charcoal-muted">
                          Spot held — chat unlocks once Seated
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
      )}

      {/* Hosting Tab */}
      {subTab === 'hosting' && (
        <section className="space-y-6">
          {hostedTables.length === 0 ? (
            <div className="rounded-3xl border border-sand/70 bg-card px-6 py-10 text-center text-sm text-charcoal-muted">
              You haven&apos;t opened a table yet. Tap Host to post one.
            </div>
          ) : (
            hostedTables.map((table) => {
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
                  className="rounded-3xl border border-sand/70 bg-card p-6 sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-charcoal-muted">
                        {table.dateTimeLabel} · {table.neighborhood} ·{' '}
                        <span className="font-semibold text-terracotta-dark">
                          {table.openSeatsRemaining === 0
                            ? 'Table full'
                            : `${table.openSeatsRemaining} open ${
                                table.openSeatsRemaining === 1 ? 'seat' : 'seats'
                              } left`}
                        </span>
                      </p>
                      <h2 className="mt-2 text-xl font-bold text-charcoal">
                        {table.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => openTableChat(table.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sand px-4 py-2 text-xs font-semibold text-charcoal transition-colors hover:bg-paper"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-terracotta" />
                      <span>Open Table Chat</span>
                    </button>
                  </div>

                  {/* Seated Guests + Quiet Attendance Marker */}
                  {seatedGuests.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-sand/60 pt-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                        Seated guests &amp; attendance
                      </span>
                      <div className="space-y-2">
                        {seatedGuests.map((guest) => {
                          const outcome = table.attendanceByGuest?.[guest.id];
                          return (
                            <div
                              key={guest.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <span className="inline-flex items-center gap-1.5 font-semibold text-sage">
                                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                                <span>{guest.name}</span>
                                {guest.plusOne ? ` + ${guest.plusOne}` : ''}
                              </span>

                              <div
                                role="group"
                                aria-label={`Mark attendance for ${guest.name}`}
                                className="inline-flex items-center gap-1.5"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    void markAttendance(
                                      table.id,
                                      guest.id,
                                      'showed_up',
                                    )
                                  }
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    outcome === 'showed_up'
                                      ? 'bg-sage text-white'
                                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                                  }`}
                                >
                                  Showed up
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void markAttendance(
                                      table.id,
                                      guest.id,
                                      'no_show',
                                    )
                                  }
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    outcome === 'no_show'
                                      ? 'bg-charcoal text-cream'
                                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                                  }`}
                                >
                                  No-show
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Incoming Requests */}
                  <div className="mt-6 border-t border-sand/60 pt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                      Incoming requests ({incomingActionable.length})
                    </p>

                    {incomingActionable.length === 0 ? (
                      <p className="mt-3 text-xs text-charcoal-muted">
                        No pending requests right now.
                      </p>
                    ) : (
                      <div className="mt-3 divide-y divide-sand/60">
                        {incomingActionable.map((req) => {
                          const notEnoughSeats =
                            req.status !== 'Claimed' &&
                            table.openSeatsRemaining < req.seatsRequested;

                          return (
                            <div
                              key={req.id}
                              data-request-card={req.id}
                              className="flex flex-col justify-between gap-4 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                  style={{ backgroundColor: req.avatarColor }}
                                >
                                  {req.avatarInitials}
                                </div>
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <p className="text-sm font-semibold text-charcoal">
                                      {req.requesterName}, {req.requesterAge}
                                    </p>
                                    {req.status === 'Claimed' && (
                                      <StatusIndicator status="Claimed" />
                                    )}
                                    {req.bringingPlusOne && (
                                      <span className="text-xs font-medium text-terracotta-dark">
                                        Pair (+1 {req.bringingPlusOne} · 2 seats)
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-[11px] font-medium text-charcoal-muted">
                                    {formatReliabilityLabel(
                                      req.requesterReliability,
                                    )}
                                  </p>

                                  {req.note && (
                                    <p className="text-xs text-charcoal">
                                      {req.icebreakerPrompt ? (
                                        <span className="text-charcoal-muted">
                                          {req.icebreakerPrompt}{' '}
                                        </span>
                                      ) : null}
                                      <span className="italic">
                                        &ldquo;{req.note}&rdquo;
                                      </span>
                                    </p>
                                  )}

                                  {req.friendVouch && (
                                    <p className="text-xs text-charcoal-muted">
                                      Vouch: &ldquo;{req.friendVouch}&rdquo;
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
                                  className="rounded-full border border-sand px-4 py-2 text-xs font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
                                >
                                  Decline
                                </button>
                                <button
                                  type="button"
                                  disabled={notEnoughSeats}
                                  onClick={() =>
                                    void handleDecision(req.id, 'Seated')
                                  }
                                  className="rounded-full bg-sage px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  {notEnoughSeats
                                    ? 'Not enough seats'
                                    : req.status === 'Claimed'
                                      ? 'Confirm Seated'
                                      : 'Accept'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      <TableChatDrawer />
      <NextRoundModal
        table={nextRoundTable}
        onClose={() => setNextRoundTable(null)}
      />
    </div>
  );
}
