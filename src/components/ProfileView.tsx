import { useEffect, useState, type FormEvent } from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import { MANUAL_AREA_OPTIONS } from '../services/locationService';
import { formatReliabilityLabel } from '../utils/tableHelpers';

export function ProfileView() {
  const {
    snapshot,
    location,
    updateProfile,
    requestGeolocation,
    setManualArea,
    clearLocation,
    resetDemo,
  } = useOpenSeat();
  const profile = snapshot?.profile;

  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(String(profile?.age ?? 28));
  const [neighborhood, setNeighborhood] = useState(profile?.neighborhood ?? '');
  const [vibeBio, setVibeBio] = useState(profile?.vibeBio ?? '');
  const [hasPlusOne, setHasPlusOne] = useState(Boolean(profile?.plusOneDefault));
  const [friendName, setFriendName] = useState(
    profile?.plusOneDefault?.name ?? '',
  );
  const [friendRelation, setFriendRelation] = useState(
    profile?.plusOneDefault?.relation ?? 'Friend',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customCity, setCustomCity] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setAge(String(profile.age));
    setNeighborhood(profile.neighborhood);
    setVibeBio(profile.vibeBio);
    setHasPlusOne(Boolean(profile.plusOneDefault));
    setFriendName(profile.plusOneDefault?.name ?? '');
    setFriendRelation(profile.plusOneDefault?.relation ?? 'Friend');
  }, [profile]);

  if (!profile) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const parsedAge = Math.min(99, Math.max(18, Number(age) || 28));
      await updateProfile({
        name: name.trim() || profile.name,
        age: parsedAge,
        neighborhood: neighborhood.trim() || profile.neighborhood,
        vibeBio: vibeBio.trim() || profile.vibeBio,
        plusOneDefault:
          hasPlusOne && friendName.trim()
            ? {
                name: friendName.trim(),
                relation: friendRelation.trim() || 'Friend',
              }
            : null,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    try {
      await resetDemo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not reset demo data.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          Your Table Card
        </h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          Shown to hosts when you request an open seat and to guests joining your tables.
        </p>
      </div>

      {/* Minimal Identity Header */}
      <div className="flex items-center gap-4 border-b border-sand/70 pb-6">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
          style={{ backgroundColor: profile.avatarColor }}
        >
          {profile.avatarInitials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-charcoal">
            {profile.name}, {profile.age}
          </p>
          <p className="text-xs font-medium text-charcoal-muted">
            {profile.neighborhood} · {formatReliabilityLabel(profile.reliability)}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-7">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              Your name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              required
            />
          </div>
          <div>
            <label
              htmlFor="profile-age"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              Age
            </label>
            <input
              id="profile-age"
              type="number"
              min={18}
              max={99}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-neighborhood"
            className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Neighborhood
          </label>
          <input
            id="profile-neighborhood"
            type="text"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="mt-2 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            required
          />
        </div>

        <div>
          <label
            htmlFor="profile-vibe"
            className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Short vibe bio
          </label>
          <textarea
            id="profile-vibe"
            rows={2}
            value={vibeBio}
            onChange={(e) => setVibeBio(e.target.value)}
            className="mt-2 w-full resize-none border-0 border-b border-sand bg-transparent pb-2 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            required
          />
        </div>

        {/* Location Preferences Row */}
        <div className="space-y-3 border-t border-sand/70 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-charcoal">Location</p>
                <p className="text-xs text-charcoal-muted">
                  {location.status === 'granted'
                    ? 'Using browser location (approximate distance only)'
                    : location.manualArea
                      ? `Manual area: ${location.manualArea}`
                      : location.errorMessage
                        ? location.errorMessage
                        : 'Not set — optional for nearest distance sorting'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={location.status === 'requesting'}
                onClick={() => void requestGeolocation()}
                className="rounded-full border border-sand px-3.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-paper disabled:opacity-60"
              >
                {location.status === 'requesting'
                  ? 'Requesting...'
                  : location.status === 'granted'
                    ? 'Update location'
                    : 'Use my location'}
              </button>
              {(location.status === 'granted' || location.manualArea) && (
                <button
                  type="button"
                  onClick={() => void clearLocation()}
                  className="rounded-full px-3 py-1.5 text-xs font-medium text-charcoal-muted hover:text-charcoal"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="profile-manual-area"
              className="text-xs text-charcoal-muted"
            >
              Or pick neighborhood:
            </label>
            <select
              id="profile-manual-area"
              value={location.manualArea ?? ''}
              onChange={(e) =>
                void setManualArea(e.target.value ? e.target.value : null)
              }
              className="rounded-full border border-sand bg-card px-3 py-1 text-xs font-medium text-charcoal focus:border-terracotta focus:outline-none"
            >
              <option value="">None</option>
              {MANUAL_AREA_OPTIONS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              placeholder="Or type city / area"
              aria-label="Custom city or neighborhood"
              className="w-36 rounded-full border border-sand bg-card px-3 py-1 text-xs text-charcoal focus:border-terracotta focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (customCity.trim()) {
                  void setManualArea(customCity.trim());
                  setCustomCity('');
                }
              }}
              className="rounded-full bg-paper px-3 py-1 text-xs font-semibold text-charcoal hover:bg-sand-soft"
            >
              Set area
            </button>
          </div>
          <p className="text-[11px] text-charcoal-muted">
            Nearby venues powered by © OpenStreetMap contributors.
          </p>
        </div>

        {/* Optional +1 Companion */}
        <div className="border-t border-sand/70 pt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-charcoal">
                Default +1 friend companion
              </p>
              <p className="text-xs text-charcoal-muted">
                Pre-fills when you request a +1 welcome table.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hasPlusOne}
              aria-label="Toggle default +1 companion"
              onClick={() => setHasPlusOne((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                hasPlusOne ? 'bg-terracotta' : 'bg-sand'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  hasPlusOne ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {hasPlusOne && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-plusone-name"
                  className="block text-xs font-medium text-charcoal-muted"
                >
                  Friend&apos;s first name
                </label>
                <input
                  id="profile-plusone-name"
                  type="text"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="Sam"
                  className="mt-1.5 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-plusone-relation"
                  className="block text-xs font-medium text-charcoal-muted"
                >
                  How you know them
                </label>
                <input
                  id="profile-plusone-relation"
                  type="text"
                  value={friendRelation}
                  onChange={(e) => setFriendRelation(e.target.value)}
                  placeholder="Best friend"
                  className="mt-1.5 w-full border-0 border-b border-sand bg-transparent pb-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs font-semibold text-terracotta-dark"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand/70 pt-6">
          <button
            type="button"
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-2 rounded-full border border-sand px-5 py-2.5 text-xs font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset demo data</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-terracotta px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
