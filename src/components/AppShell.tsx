import type { ReactNode } from 'react';
import { Compass, PlusCircle, Armchair, User } from 'lucide-react';
import { useOpenSeat, type NavTab } from '../context/OpenSeatContext';
import { OpenSeatLogo } from './OpenSeatLogo';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'host', label: 'Host (+)', icon: PlusCircle },
  { id: 'tables', label: 'My Tables', icon: Armchair },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    pendingIncomingCount,
    snapshot,
  } = useOpenSeat();

  return (
    <div className="min-h-screen bg-cream text-charcoal md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-sand md:bg-card md:px-5 md:py-6">
        <div>
          <OpenSeatLogo size="md" />
          <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
            Meet your person at the table.
          </p>

          <nav aria-label="Primary navigation" className="mt-8 space-y-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-terracotta text-white shadow-sm'
                      : 'text-charcoal-muted hover:bg-paper hover:text-charcoal'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </span>
                  {id === 'tables' && pendingIncomingCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-terracotta-soft text-terracotta-dark'
                      }`}
                    >
                      {pendingIncomingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {snapshot && (
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="flex items-center gap-3 rounded-2xl border border-sand bg-cream/70 p-3 text-left transition-colors hover:border-terracotta/40"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: snapshot.profile.avatarColor }}
            >
              {snapshot.profile.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-charcoal">
                {snapshot.profile.name}
              </p>
              <p className="truncate text-xs text-charcoal-muted">
                {snapshot.profile.neighborhood}
              </p>
            </div>
          </button>
        )}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sand bg-cream/90 px-4 py-3 backdrop-blur-md md:hidden">
        <OpenSeatLogo size="sm" />
        {snapshot && (
          <span className="rounded-full border border-sand bg-card px-3 py-1 text-xs font-medium text-charcoal-muted">
            {snapshot.profile.neighborhood}
          </span>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-10">
        <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 md:px-10 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-terracotta'
                    : 'text-charcoal-muted hover:text-charcoal'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.25]' : ''}`} />
                <span>{label}</span>
                {id === 'tables' && pendingIncomingCount > 0 && (
                  <span className="absolute right-3 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                    {pendingIncomingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
