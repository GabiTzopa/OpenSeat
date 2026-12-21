import { useState, type FormEvent } from 'react';
import { useOpenSeat } from '../context/OpenSeatContext';
import type {
  GeoCoords,
  TableCategory,
  TableIntent,
  TableVibe,
} from '../types/openseat';

const CATEGORY_TO_VIBE: Record<TableCategory, TableVibe> = {
  'Coffee & Café': 'Coffee & Walk',
  'Active / Sports': 'Active & Casual',
  'Food & Drinks': 'Food & Late Night',
  'Games & Trivia': 'Games & Drinks',
  'Music & Events': 'Live & Local',
  'Chill Walk': 'Coffee & Walk',
};

const CATEGORY_OPTIONS: TableCategory[] = [
  'Coffee & Café',
  'Active / Sports',
  'Food & Drinks',
  'Games & Trivia',
  'Music & Events',
  'Chill Walk',
];

const INTENT_OPTIONS: TableIntent[] = [
  'Dating / 1-on-1',
  'Friends & Group Hangouts',
  'Either — Open to vibe',
];

const DAY_PRESETS = ['Tonight', 'Tomorrow', 'Fri', 'Sat', 'Sun'] as const;
const TIME_PRESETS = ['6:30 PM', '7:30 PM', '8:00 PM', '9:00 PM'] as const;
const ICEBREAKER_PRESETS = [
  'Your go-to coffee order?',
  "Best game you've played lately?",
  'Your go-to bowling team name?',
  'Favorite local spot right now?',
] as const;

export function CreateTableView() {
  const { snapshot, nearbyVenues, createTable, setActiveTab } = useOpenSeat();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TableCategory>('Games & Trivia');
  const [intent, setIntent] = useState<TableIntent>('Either — Open to vibe');
  const [dayPreset, setDayPreset] = useState<string>('Tonight');
  const [timeText, setTimeText] = useState('8:00 PM');
  const [neighborhood, setNeighborhood] = useState(
    snapshot?.profile.neighborhood ?? 'Mission District',
  );
  const [venueHint, setVenueHint] = useState('');
  const [selectedVenueCoords, setSelectedVenueCoords] =
    useState<GeoCoords | null>(null);
  const [icebreakerPrompt, setIcebreakerPrompt] = useState<string>(
    ICEBREAKER_PRESETS[0],
  );
  const [publicVenue, setPublicVenue] = useState(true);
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
        vibe: CATEGORY_TO_VIBE[category],
        category,
        intent,
        lat: selectedVenueCoords?.lat,
        lng: selectedVenueCoords?.lng,
        dateTimeLabel: `${dayPreset} · ${timeText.trim() || '8:00 PM'}`,
        isTonight: dayPreset === 'Tonight',
        neighborhood: neighborhood.trim(),
        venueHint: venueHint.trim() || undefined,
        publicVenue,
        icebreakerPrompt: icebreakerPrompt.trim() || undefined,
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
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          Open a Table
        </h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          Post a plan you&apos;re already doing and leave 1–4 open seats for someone to join.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-8">
        {/* Plan Title */}
        <div>
          <label
            htmlFor="table-title"
            className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Plan title
          </label>
          <input
            id="table-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Thursday trivia at The Attic"
            className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2.5 text-base font-medium text-charcoal placeholder:text-charcoal-muted/55 focus:border-terracotta focus:outline-none"
          />
        </div>

        {/* Vibe / Category */}
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Table vibe / category
          </span>
          <div className="mt-3 flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((option) => {
              const active = category === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-charcoal text-cream'
                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Looking For (Intent) */}
        <div className="border-t border-sand/70 pt-6">
          <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Looking for
          </span>
          <div className="mt-3 flex flex-wrap gap-2">
            {INTENT_OPTIONS.map((option) => {
              const active = intent === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setIntent(option)}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-terracotta text-white'
                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Time */}
        <div className="space-y-4 border-t border-sand/70 pt-6">
          <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Date &amp; time
          </span>

          <div className="flex flex-wrap gap-2">
            {DAY_PRESETS.map((day) => {
              const active = dayPreset === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDayPreset(day)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-terracotta text-white'
                      : 'bg-paper text-charcoal-muted hover:text-charcoal'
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
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  timeText === preset
                    ? 'bg-terracotta-soft font-semibold text-terracotta-dark'
                    : 'text-charcoal-muted hover:bg-paper hover:text-charcoal'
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
              className="w-24 border-0 border-b border-sand bg-transparent pb-1 text-xs font-semibold text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>
        </div>

        {/* Neighborhood & Optional Spot */}
        <div className="space-y-6 border-t border-sand/70 pt-6">
          <div>
            <label
              htmlFor="table-neighborhood"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              Neighborhood
            </label>
            <input
              id="table-neighborhood"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Mission District"
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="table-venue"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              Spot hint (optional)
            </label>
            <input
              id="table-venue"
              type="text"
              value={venueHint}
              onChange={(e) => {
                setVenueHint(e.target.value);
                setSelectedVenueCoords(null);
              }}
              placeholder="Corner booth near the patio"
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2.5 text-sm font-medium text-charcoal placeholder:text-charcoal-muted/55 focus:border-terracotta focus:outline-none"
            />
            {nearbyVenues.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-[11px] text-charcoal-muted">
                  Nearby spots (© OpenStreetMap contributors):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {nearbyVenues.slice(0, 6).map((venue) => {
                    const active = venueHint === venue.name;
                    return (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => {
                          setVenueHint(venue.name);
                          setSelectedVenueCoords({
                            lat: venue.lat,
                            lng: venue.lng,
                          });
                          if (venue.area) {
                            setNeighborhood(venue.area);
                          }
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-terracotta-soft font-semibold text-terracotta-dark'
                            : 'bg-paper text-charcoal-muted hover:text-charcoal'
                        }`}
                      >
                        {venue.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Total Open Seats (1-4) */}
        <div className="border-t border-sand/70 pt-6">
          <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Total open seats (1–4)
          </span>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((num) => {
              const active = openSeatsTotal === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setOpenSeatsTotal(num)}
                  aria-pressed={active}
                  className={`rounded-full border py-2.5 text-sm font-bold transition-colors ${
                    active
                      ? 'border-terracotta bg-terracotta text-white'
                      : 'border-sand bg-card text-charcoal hover:bg-paper'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Structured Icebreaker Prompt */}
        <div className="space-y-3 border-t border-sand/70 pt-6">
          <label
            htmlFor="table-icebreaker"
            className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Icebreaker prompt (optional)
          </label>
          <div className="flex flex-wrap gap-2">
            {ICEBREAKER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setIcebreakerPrompt(preset)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  icebreakerPrompt === preset
                    ? 'bg-terracotta-soft font-semibold text-terracotta-dark'
                    : 'bg-paper text-charcoal-muted hover:text-charcoal'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            id="table-icebreaker"
            type="text"
            value={icebreakerPrompt}
            onChange={(e) => setIcebreakerPrompt(e.target.value)}
            placeholder="Ask a fun 1-line question instead of generic small talk..."
            className="w-full border-0 border-b border-sand bg-transparent pb-2 text-sm font-medium text-charcoal placeholder:text-charcoal-muted/55 focus:border-terracotta focus:outline-none"
          />
        </div>

        {/* +1 Welcome, Public Venue & Companion Toggles */}
        <div className="divide-y divide-sand/60 border-t border-sand/70 pt-2">
          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-semibold text-charcoal">
                Public venue
              </p>
              <p className="text-xs text-charcoal-muted">
                Café, bowling alley, trivia bar, or public park.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={publicVenue}
              aria-label="Public venue toggle"
              onClick={() => setPublicVenue((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                publicVenue ? 'bg-sage' : 'bg-sand'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  publicVenue ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-semibold text-charcoal">
                +1 welcome / Bring a friend
              </p>
              <p className="text-xs text-charcoal-muted">
                Guests can bring a friend when 2+ seats are open.
              </p>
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

          <div className="py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  I&apos;m bringing a friend
                </p>
                <p className="text-xs text-charcoal-muted">
                  Adds your friend to the host line on your table card.
                </p>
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
                className="mt-3 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-semibold text-charcoal">
                Instant claim (spontaneous)
              </p>
              <p className="text-xs text-charcoal-muted">
                Hold seats as Claimed immediately without manual review.
              </p>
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

        {error && (
          <p
            role="alert"
            className="text-xs font-semibold text-terracotta-dark"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-terracotta px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-terracotta-dark active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? 'Opening table...' : 'Open this table'}
        </button>
      </form>
    </div>
  );
}
