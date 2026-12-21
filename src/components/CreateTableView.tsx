import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, Sparkles, UserPlus, Users } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type { TableVibe } from '../types/openseat';

const VIBE_OPTIONS: TableVibe[] = [
  'Games & Drinks',
  'Food & Late Night',
  'Coffee & Walk',
  'Live & Local',
  'Active & Casual',
];

const DAY_PRESETS = ['Tonight', 'Tomorrow', 'Fri', 'Sat', 'Sun'] as const;
const TIME_PRESETS = ['6:30 PM', '7:30 PM', '8:00 PM', '9:00 PM'] as const;

export function CreateTableView() {
  const { snapshot, createTable, setActiveTab } = useOpenSeat();

  const [title, setTitle] = useState('');
  const [vibe, setVibe] = useState<TableVibe>('Games & Drinks');
  const [dayPreset, setDayPreset] = useState<string>('Tonight');
  const [timeText, setTimeText] = useState('8:00 PM');
  const [neighborhood, setNeighborhood] = useState(
    snapshot?.profile.neighborhood ?? 'Mission District',
  );
  const [venueHint, setVenueHint] = useState('');
  const [openSeatsTotal, setOpenSeatsTotal] = useState<number>(2);
  const [plusOneWelcome, setPlusOneWelcome] = useState(true);
  const [bringingHostFriend, setBringingHostFriend] = useState(false);
  const [hostFriendName, setHostFriendName] = useState(
    snapshot?.profile.plusOneDefault?.name ?? '',
  );
  const [instantClaim, setInstantClaim] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please add a plan title so folks know what the table is for.');
      return;
    }
    if (!neighborhood.trim()) {
      setError('Please enter a rough neighborhood or area.');
      return;
    }

    setSubmitting(true);
    try {
      await createTable({
        title: title.trim(),
        vibe,
        dateTimeLabel: `${dayPreset} · ${timeText.trim() || '8:00 PM'}`,
        isTonight: dayPreset === 'Tonight',
        neighborhood: neighborhood.trim(),
        venueHint: venueHint.trim() || undefined,
        openSeatsTotal,
        plusOneWelcome,
        hostFriendName:
          bringingHostFriend && hostFriendName.trim()
            ? hostFriendName.trim()
            : undefined,
        instantClaim,
      });
      setActiveTab('discover');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create this table.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          Open a Table
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Post a real plan with 1–4 open seats. Folks request a spot or bring a +1.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-sand bg-card p-6 shadow-xs sm:p-7"
      >
        {/* Plan Title */}
        <div>
          <label
            htmlFor="table-title"
            className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
          >
            Plan title
          </label>
          <input
            id="table-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Thursday trivia at The Attic"
            className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm font-medium text-charcoal placeholder:text-charcoal-muted/60 focus:border-terracotta focus:outline-none"
          />
        </div>

        {/* Vibe / Category */}
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
            Vibe &amp; category
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {VIBE_OPTIONS.map((option) => {
              const active = vibe === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setVibe(option)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-charcoal text-cream'
                      : 'border border-sand bg-cream text-charcoal-muted hover:border-terracotta/40 hover:text-charcoal'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Time */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">
            <Calendar className="h-3.5 w-3.5 text-terracotta" />
            <span>Date &amp; time</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DAY_PRESETS.map((day) => {
              const active = dayPreset === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDayPreset(day)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-terracotta text-white'
                      : 'border border-sand bg-cream text-charcoal-muted hover:bg-paper'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTimeText(preset)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  timeText === preset
                    ? 'bg-terracotta-soft text-terracotta-dark'
                    : 'bg-paper text-charcoal-muted hover:text-charcoal'
                }`}
              >
                {preset}
              </button>
            ))}
            <input
              aria-label="Custom time"
              type="text"
              value={timeText}
              onChange={(e) => setTimeText(e.target.value)}
              className="w-28 rounded-xl border border-sand bg-cream px-3 py-1.5 text-xs font-semibold text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>
        </div>

        {/* Neighborhood & Optional Spot */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="table-neighborhood"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-charcoal-muted"
            >
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              <span>Neighborhood / area</span>
            </label>
            <input
              id="table-neighborhood"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Mission District"
              className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="table-venue"
              className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
            >
              Spot hint (optional)
            </label>
            <input
              id="table-venue"
              type="text"
              value={venueHint}
              onChange={(e) => setVenueHint(e.target.value)}
              placeholder="Corner booth near the patio"
              className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal placeholder:text-charcoal-muted/60 focus:border-terracotta focus:outline-none"
            />
          </div>
        </div>

        {/* Total Open Seats (1-4) */}
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
            Total open seats (1–4)
          </span>
          <div className="mt-2 grid grid-cols-4 gap-2.5">
            {[1, 2, 3, 4].map((num) => {
              const active = openSeatsTotal === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setOpenSeatsTotal(num)}
                  aria-pressed={active}
                  className={`rounded-2xl border py-3 text-sm font-bold transition-all ${
                    active
                      ? 'border-terracotta bg-terracotta text-white shadow-xs'
                      : 'border-sand bg-cream text-charcoal hover:bg-paper'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-charcoal-muted">
            Counts open guest spots at the table beyond you
            {bringingHostFriend && hostFriendName.trim()
              ? ` and ${hostFriendName.trim()}`
              : ''}
            .
          </p>
        </div>

        {/* +1 Welcome & Host Friend Options */}
        <div className="space-y-3 rounded-2xl border border-sand bg-paper/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserPlus className="h-4 w-4 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  +1 welcome / Bring a friend
                </p>
                <p className="text-xs text-charcoal-muted">
                  Guests can bring a friend when 2+ seats are open.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={plusOneWelcome}
              aria-label="Allow guests to bring a +1 friend"
              onClick={() => setPlusOneWelcome((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                plusOneWelcome ? 'bg-terracotta' : 'bg-sand'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  plusOneWelcome ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="border-t border-sand-soft pt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-charcoal-muted" />
                <div>
                  <p className="text-sm font-semibold text-charcoal">
                    I&apos;m bringing a friend
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    Shows &ldquo;Joined by [Friend]&rdquo; on your table card.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={bringingHostFriend}
                aria-label="I am bringing a friend"
                onClick={() => setBringingHostFriend((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  bringingHostFriend ? 'bg-charcoal' : 'bg-sand'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    bringingHostFriend ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {bringingHostFriend && (
              <input
                type="text"
                value={hostFriendName}
                onChange={(e) => setHostFriendName(e.target.value)}
                placeholder="Friend's first name (e.g., Sam)"
                aria-label="Your friend's first name"
                className="mt-3 w-full rounded-xl border border-sand bg-card px-3 py-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
              />
            )}
          </div>

          <div className="border-t border-sand-soft pt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-sage" />
                <div>
                  <p className="text-sm font-semibold text-charcoal">
                    Instant claim (spontaneous)
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    Hold seats as Claimed immediately without manual review.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={instantClaim}
                aria-label="Instant claim spontaneous mode"
                onClick={() => setInstantClaim((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  instantClaim ? 'bg-sage' : 'bg-sand'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    instantClaim ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-terracotta-soft px-3.5 py-2.5 text-xs font-semibold text-terracotta-dark"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-terracotta px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-terracotta-dark active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? 'Opening table...' : 'Open this table'}
        </button>
      </form>
    </div>
  );
}
