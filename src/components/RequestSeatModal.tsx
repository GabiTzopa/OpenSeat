import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type { TableListing } from '../types/openseat';

interface RequestSeatModalProps {
  table: TableListing | null;
  onClose: () => void;
}

export function RequestSeatModal({ table, onClose }: RequestSeatModalProps) {
  const { snapshot, requestSeat } = useOpenSeat();
  const defaultFriend = snapshot?.profile.plusOneDefault?.name ?? '';

  const [note, setNote] = useState('');
  const [friendVouch, setFriendVouch] = useState('');
  const [bringPlusOne, setBringPlusOne] = useState(false);
  const [friendName, setFriendName] = useState(defaultFriend);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canFitPlusOne = Boolean(table && table.openSeatsRemaining >= 2);

  useEffect(() => {
    if (!table) return;
    setNote('');
    setFriendVouch('');
    setError(null);
    setFriendName(defaultFriend);
    setBringPlusOne(
      Boolean(
        table.plusOneWelcome && defaultFriend && table.openSeatsRemaining >= 2,
      ),
    );
  }, [defaultFriend, table]);

  if (!table) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (bringPlusOne && !friendName.trim()) {
      setError("Add your +1 friend's first name or switch back to solo.");
      return;
    }

    setSubmitting(true);
    try {
      await requestSeat({
        tableId: table.id,
        note: note.trim() || undefined,
        friendVouch: friendVouch.trim() || undefined,
        bringingPlusOne: bringPlusOne ? friendName.trim() : null,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send seat request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-seat-title"
        className="w-full max-w-md rounded-t-3xl border border-sand bg-card p-6 shadow-xl sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-terracotta-dark">
              {table.dateTimeLabel} · {table.neighborhood}
              {table.publicVenue ? ' · Public venue' : ''}
            </p>
            <h2
              id="request-seat-title"
              className="mt-1 text-xl font-bold text-charcoal"
            >
              {table.title}
            </h2>
            <p className="mt-0.5 text-xs text-charcoal-muted">
              Hosted by {table.host.name} · {table.openSeatsRemaining} open{' '}
              {table.openSeatsRemaining === 1 ? 'seat' : 'seats'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close request modal"
            className="rounded-full p-1.5 text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Structured Icebreaker Prompt */}
          <div>
            <label
              htmlFor="seat-note"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              {table.icebreakerPrompt
                ? `Icebreaker: ${table.icebreakerPrompt}`
                : `1-line note for ${table.host.name}`}
            </label>
            <input
              id="seat-note"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                table.icebreakerPrompt
                  ? 'Answer in 1 line...'
                  : 'Add a quick 1-line note (optional)'
              }
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-terracotta focus:outline-none"
            />
          </div>

          {/* Solo vs Pair (+1) */}
          {table.plusOneWelcome && (
            <div className="space-y-3 border-t border-sand/60 pt-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                How are you pulling up?
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBringPlusOne(false)}
                  aria-pressed={!bringPlusOne}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    !bringPlusOne
                      ? 'bg-charcoal text-cream'
                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  Requesting solo
                </button>
                <button
                  type="button"
                  disabled={!canFitPlusOne}
                  onClick={() => setBringPlusOne(true)}
                  aria-pressed={bringPlusOne}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    bringPlusOne
                      ? 'bg-terracotta text-white'
                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  Requesting as a pair (+1)
                </button>
              </div>
              <p className="text-xs text-charcoal-muted">
                {canFitPlusOne
                  ? 'Pair reserves 2 open seats (you + your +1).'
                  : '1 open seat left — solo only'}
              </p>

              {bringPlusOne && canFitPlusOne && (
                <div>
                  <label
                    htmlFor="plus-one-friend-name"
                    className="block text-xs font-medium text-charcoal-muted"
                  >
                    Friend&apos;s first name
                  </label>
                  <input
                    id="plus-one-friend-name"
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="Sam"
                    className="mt-1.5 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Optional Friend Vouch */}
          <div className="border-t border-sand/60 pt-4">
            <label
              htmlFor="friend-vouch"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              Friend vouch (optional)
            </label>
            <input
              id="friend-vouch"
              type="text"
              maxLength={140}
              value={friendVouch}
              onChange={(e) => setFriendVouch(e.target.value)}
              placeholder="Why you should sit with us..."
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-terracotta focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-terracotta-dark">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark disabled:opacity-60"
            >
              {submitting
                ? 'Sending...'
                : table.instantClaim
                  ? 'Claim seat now'
                  : 'Send seat request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
