import { Armchair, ArrowRight, Compass, MessageCircle } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';
import { OpenSeatLogo } from './OpenSeatLogo';

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Pick a Table',
    description: 'Browse real plans happening nearby (coffee, bowling, trivia).',
    icon: Compass,
  },
  {
    step: '2',
    title: 'Request a Seat',
    description: 'Send a quick 1-line note (bring a +1 if allowed).',
    icon: Armchair,
  },
  {
    step: '3',
    title: "You're In",
    description: 'Host accepts, you get Seated, and chat opens to meet up.',
    icon: MessageCircle,
  },
];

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

        <p className="mt-5 text-lg font-semibold text-charcoal sm:text-xl">
          Skip the interview. Pull up a chair.
        </p>

        <p className="mt-3 max-w-xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          A casual hangout &amp; dating app where you join real local plans instead of swiping endlessly.
        </p>

        <div className="mt-10">
          <button
            type="button"
            onClick={() => enterApp('discover')}
            className="inline-flex items-center gap-2.5 rounded-full bg-terracotta px-8 py-4 text-base font-bold text-white transition-all hover:bg-terracotta-dark active:scale-[0.98]"
          >
            <span>Explore Open Seats</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Minimal Horizontal 3-Step How It Works Strip */}
        <section
          aria-label="How it works"
          className="mt-16 w-full border-t border-sand/70 pt-10 text-left"
        >
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-charcoal-muted">
            How it works
          </p>
          <div className="mt-6 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {HOW_IT_WORKS.map(({ step, title, description, icon: Icon }) => (
              <div key={step} className="space-y-2">
                <div className="inline-flex items-center gap-2 text-terracotta-dark">
                  <Icon className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {step}. {title}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-charcoal-muted">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative mx-auto w-full max-w-4xl border-t border-sand/70 px-6 py-6 text-center text-xs text-charcoal-muted sm:px-10">
        Warm tables · Group-first · +1 friendly · Venues © OpenStreetMap contributors
      </footer>
    </div>
  );
}
