import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, X } from 'lucide-react';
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
  const [bringPlusOne, setBringPlusOne] = useState(false);
  const [friendName, setFriendName] = useState(defaultFriend);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canFitPlusOne = Boolean(table && table.openSeatsRemaining >= 2);

  useEffect(() => {
    if (!table) return;
    setNote('');
    setError(null);
    setFriendName(defaultFriend);
    setBringPlusOne(
      Boolean(table.plusOneWelcome && defaultFriend && table.openSeatsRemaining >= 2),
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
        className="w-full max-w-md rounded-t-3xl border border-sand bg-card p-6 shadow-xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
              {table.dateTimeLabel} · {table.neighborhood}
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
            className="rounded-xl p-1.5 text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="seat-note"
              className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
            >
              1-line note for {table.host.name}
            </label>
            <input
              id="seat-note"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a quick 1-line note (optional)"
              className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-terracotta focus:outline-none"
            />
          </div>

          {table.plusOneWelcome && (
            <div className="rounded-2xl border border-sand bg-paper/70 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <UserPlus className="h-4 w-4 text-terracotta" />
                  <div>
                    <p className="text-sm font-semibold text-charcoal">
                      Bring a +1 friend
                    </p>
                    <p className="text-xs text-charcoal-muted">
                      {canFitPlusOne
                        ? 'Reserves 2 open seats (you + your friend).'
                        : '1 open seat left — solo only'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={bringPlusOne}
                  aria-label="Bring a +1 friend"
                  disabled={!canFitPlusOne}
                  onClick={() => setBringPlusOne((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    bringPlusOne ? 'bg-terracotta' : 'bg-sand'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      bringPlusOne ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {bringPlusOne && canFitPlusOne && (
                <div className="mt-3">
                  <label
                    htmlFor="plus-one-friend-name"
                    className="block text-xs font-semibold text-charcoal-muted"
                  >
                    Friend&apos;s first name
                  </label>
                  <input
                    id="plus-one-friend-name"
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="Sam"
                    className="mt-1 w-full rounded-xl border border-sand bg-card px-3 py-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-terracotta-soft px-3 py-2 text-xs font-semibold text-terracotta-dark">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-sand bg-cream px-4 py-2.5 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-terracotta px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-terracotta-dark disabled:opacity-60"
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
