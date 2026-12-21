import { ArrowRight } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import { OpenSeatLogo } from './OpenSeatLogo';

export function LandingScreen() {
  const { enterApp } = useOpenSeat();

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-cream text-charcoal">
      {/* Subtle warm café ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-terracotta-soft/45 blur-3xl"
      />

      <header className="relative mx-auto w-full max-w-4xl px-6 pt-8 sm:px-10 sm:pt-10">
        <OpenSeatLogo size="md" />
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16 text-center sm:px-10 sm:py-24">
        <h1 className="text-4xl font-extrabold tracking-tight text-charcoal sm:text-6xl sm:leading-[1.08]">
          Meet your person at the table.
        </h1>

        <p className="mt-5 max-w-lg text-lg font-medium text-charcoal-muted sm:text-xl">
          Skip the interview. Pull up a chair.
        </p>

        <div className="mt-10">
          <button
            type="button"
            onClick={() => enterApp('discover')}
            className="inline-flex items-center gap-2.5 rounded-full bg-terracotta px-8 py-4 text-base font-bold text-white transition-all hover:bg-terracotta-dark active:scale-[0.98]"
          >
            <span>Pull up a chair</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Single calm floating preview card (desktop / tablet) */}
        <div className="mt-16 hidden w-full max-w-md rounded-3xl border border-sand/80 bg-card/90 px-6 py-5 text-left backdrop-blur-xs md:block">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-bold text-charcoal">
              Bowling at 8 PM
            </h2>
            <span className="text-xs font-medium text-charcoal-muted">
              Tonight · Mission District
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-charcoal" />
                <span className="h-3 w-3 rounded-full bg-charcoal" />
                <span className="open-seat-glow h-3.5 w-3.5 rounded-full border-2 border-terracotta bg-card" />
                <span className="open-seat-glow h-3.5 w-3.5 rounded-full border-2 border-terracotta bg-card" />
              </div>
              <span className="text-xs font-semibold text-charcoal-muted">
                2 open seats
              </span>
            </div>
            <span className="text-xs font-medium text-terracotta-dark">
              +1 welcome
            </span>
          </div>
        </div>
      </main>

      <footer className="relative mx-auto w-full max-w-4xl border-t border-sand/70 px-6 py-6 text-center text-xs text-charcoal-muted sm:px-10">
        Warm tables · Group-first · +1 friendly
      </footer>
    </div>
  );
}
