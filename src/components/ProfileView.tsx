import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, Users, Check } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';

export function ProfileView() {
  const { snapshot, updateProfile, resetDemo } = useOpenSeat();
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          Your Table Card
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Shown to hosts when you request an open seat and to guests joining your tables.
        </p>
      </div>

      {/* Preview Header Card */}
      <div className="flex items-center gap-4 rounded-3xl border border-sand bg-card p-5 shadow-xs">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
          style={{ backgroundColor: profile.avatarColor }}
        >
          {profile.avatarInitials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-charcoal">
              {profile.name}, {profile.age}
            </h2>
            <span className="rounded-full bg-sand-soft px-2.5 py-0.5 text-xs font-semibold text-charcoal-muted">
              {profile.neighborhood}
            </span>
          </div>
          <p className="mt-1 text-sm text-charcoal-muted">{profile.vibeBio}</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-sand bg-card p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="profile-name"
              className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
            >
              Your name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              required
            />
          </div>
          <div>
            <label
              htmlFor="profile-age"
              className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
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
              className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-neighborhood"
            className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
          >
            Neighborhood
          </label>
          <input
            id="profile-neighborhood"
            type="text"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            required
          />
        </div>

        <div>
          <label
            htmlFor="profile-vibe"
            className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted"
          >
            Short vibe bio
          </label>
          <textarea
            id="profile-vibe"
            rows={3}
            value={vibeBio}
            onChange={(e) => setVibeBio(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none"
            required
          />
        </div>

        {/* Optional +1 Companion */}
        <div className="rounded-2xl border border-sand bg-paper/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  Default +1 friend companion
                </p>
                <p className="text-xs text-charcoal-muted">
                  Pre-fills when you request a +1 welcome table.
                </p>
              </div>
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
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-plusone-name"
                  className="block text-xs font-semibold text-charcoal-muted"
                >
                  Friend&apos;s first name
                </label>
                <input
                  id="profile-plusone-name"
                  type="text"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="Sam"
                  className="mt-1 w-full rounded-xl border border-sand bg-card px-3 py-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-plusone-relation"
                  className="block text-xs font-semibold text-charcoal-muted"
                >
                  How you know them
                </label>
                <input
                  id="profile-plusone-relation"
                  type="text"
                  value={friendRelation}
                  onChange={(e) => setFriendRelation(e.target.value)}
                  placeholder="Best friend"
                  className="mt-1 w-full rounded-xl border border-sand bg-card px-3 py-2 text-sm text-charcoal focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-terracotta-soft px-3.5 py-2 text-xs font-semibold text-terracotta-dark"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-2 rounded-xl border border-sand bg-cream px-4 py-2.5 text-sm font-semibold text-charcoal-muted transition-colors hover:bg-paper hover:text-charcoal"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset demo data</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-terracotta px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-terracotta-dark disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
