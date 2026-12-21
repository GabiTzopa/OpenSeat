import { ArrowRight, Sparkles, Users } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import { OpenSeatLogo } from './OpenSeatLogo';

const PREVIEW_TABLES = [
  {
    title: 'Bowling at 8 PM',
    seats: '2 open seats',
    badge: '+1 welcome',
    area: 'Mission District · Tonight',
    host: 'Elena & Maya',
    filled: 2,
    open: 2,
  },
  {
    title: 'Late-night ramen',
    seats: '1 open seat',
    badge: 'Solo friendly',
    area: 'Japantown · 9:30 PM',
    host: 'Marcus, 29',
    filled: 1,
    open: 1,
  },
  {
    title: 'Board games & craft beer',
    seats: '3 open seats',
    badge: 'Group-first',
    area: 'Lower Haight · 7:15 PM',
    host: 'Priya & Devon',
    filled: 2,
    open: 3,
  },
];

export function LandingScreen() {
  const { enterApp } = useOpenSeat();

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream text-charcoal">
      {/* Subtle warm café ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-terracotta-soft/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sand-soft blur-3xl"
      />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-5 py-8 sm:px-8 md:py-12">
        <header className="flex items-center justify-between">
          <OpenSeatLogo size="md" />
          <button
            type="button"
            onClick={() => enterApp('discover')}
            className="rounded-full border border-sand bg-card px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:border-terracotta/50 hover:bg-paper"
          >
            Explore Open Seats
          </button>
        </header>

        <div className="my-10 grid items-center gap-10 md:grid-cols-12 md:gap-12">
          {/* Left Hero Copy */}
          <div className="md:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sand bg-card px-3.5 py-1.5 text-xs font-semibold text-charcoal-muted shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-terracotta" />
              <span>Real plans &amp; group tables near you</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-charcoal sm:text-5xl sm:leading-[1.1]">
              Meet your person at the table.
            </h1>

            <p className="mt-4 text-lg font-medium text-charcoal-muted sm:text-xl">
              Skip the interview. Pull up a chair.
            </p>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-charcoal-muted sm:text-base">
              No endless 1-on-1 swiping or awkward coffee-date auditions. Claim an open seat at a real local plan—solo or with a +1 friend.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => enterApp('discover')}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-terracotta px-6 py-3.5 text-base font-bold text-white shadow-sm transition-all hover:bg-terracotta-dark active:scale-[0.98]"
              >
                <span>Pull up a chair</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => enterApp('host')}
                className="inline-flex items-center gap-2 rounded-2xl border border-sand bg-card px-5 py-3.5 text-sm font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                Host a table
              </button>
            </div>
          </div>

          {/* Right Table Preview Stack */}
          <div className="space-y-3.5 md:col-span-6">
            {PREVIEW_TABLES.map((item, idx) => (
              <div
                key={item.title}
                className={`rounded-3xl border border-sand bg-card p-5 shadow-sm transition-transform ${
                  idx === 1 ? 'md:translate-x-4' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                      {item.area}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-charcoal">
                      {item.title}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-terracotta-soft px-3 py-1 text-xs font-bold text-terracotta-dark">
                    {item.seats}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-sand-soft pt-3.5">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {Array.from({ length: item.filled }).map((_, i) => (
                        <span
                          key={`f-${i}`}
                          className="h-3 w-3 rounded-full bg-charcoal"
                        />
                      ))}
                      {Array.from({ length: item.open }).map((_, i) => (
                        <span
                          key={`o-${i}`}
                          className="open-seat-glow h-3.5 w-3.5 rounded-full border-2 border-terracotta bg-card"
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-charcoal-muted">
                      {item.host}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-sand-soft px-2.5 py-1 text-xs font-semibold text-charcoal">
                    <Users className="h-3 w-3 text-charcoal-muted" />
                    {item.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-5 text-xs text-charcoal-muted">
          <span>Warm tables · Group-first · +1 friendly</span>
          <span>Local hangout MVP — zero swiping fatigue</span>
        </footer>
      </div>
    </div>
  );
}
