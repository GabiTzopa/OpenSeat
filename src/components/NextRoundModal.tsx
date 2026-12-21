import { useEffect, useState, type FormEvent } from 'react';
import { Check, Coffee, X } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type { TableListing } from '../types/openseat';

interface NextRoundModalProps {
  table: TableListing | null;
  onClose: () => void;
}

export function NextRoundModal({ table, onClose }: NextRoundModalProps) {
  const { snapshot, submitNextRoundPicks } = useOpenSeat();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const currentUserId = snapshot?.profile.id;
  const existingPicks = table
    ? (snapshot?.nextRoundPicksByTable[table.id] ?? [])
    : [];

  useEffect(() => {
    if (!table) return;
    setSelectedIds(existingPicks);
  }, [table?.id]);

  if (!table || !snapshot) return null;

  const attendees = table.participants.filter((p) => p.id !== currentUserId);

  const toggleAttendee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitNextRoundPicks(table.id, selectedIds);
      onClose();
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
        aria-labelledby="next-round-title"
        className="w-full max-w-md rounded-t-3xl border border-sand bg-card p-6 shadow-xl sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-dark">
              <Coffee className="h-3.5 w-3.5" />
              <span>Next Round · {table.title}</span>
            </p>
            <h2
              id="next-round-title"
              className="mt-1.5 text-xl font-bold text-charcoal"
            >
              Who would you grab a 1-on-1 coffee with?
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Private check-in. We only unlock a 1-on-1 Table if it&apos;s mutual.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Next Round"
            className="rounded-full p-1.5 text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          {attendees.map((person) => {
            const selected = selectedIds.includes(person.id);
            return (
              <button
                key={person.id}
                type="button"
                onClick={() => toggleAttendee(person.id)}
                aria-pressed={selected}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${
                  selected
                    ? 'border-terracotta bg-terracotta-soft/50'
                    : 'border-sand/70 bg-cream/60 hover:bg-paper'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: person.avatarColor }}
                  >
                    {person.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-charcoal">
                      {person.name}
                    </p>
                    <p className="text-xs text-charcoal-muted">
                      {person.role === 'host' ? 'Table host' : 'Joined table'}
                    </p>
                  </div>
                </div>

                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                    selected
                      ? 'border-terracotta bg-terracotta text-white'
                      : 'border-sand bg-card text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper"
            >
              Not now
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Next Round'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
