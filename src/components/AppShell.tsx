import type { ReactNode } from 'react';
import { Armchair, Compass, PlusCircle, User } from 'lucide-react';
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
      {/* Slim Airy Desktop Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-sand/70 md:bg-cream md:px-6 md:py-8">
        <div>
          <OpenSeatLogo size="md" />
          <p className="mt-2.5 text-xs leading-relaxed text-charcoal-muted">
            Meet your person at the table.
          </p>

          <nav aria-label="Primary navigation" className="mt-10 space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-paper font-bold text-charcoal'
                      : 'font-medium text-charcoal-muted hover:bg-paper/50 hover:text-charcoal'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? 'text-terracotta' : 'text-charcoal-muted'
                      }`}
                    />
                    <span>{label}</span>
                  </span>
                  {id === 'tables' && pendingIncomingCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-terracotta-dark">
                      <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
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
            className="flex items-center gap-3 border-t border-sand/70 pt-4 text-left transition-opacity hover:opacity-80"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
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
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sand/70 bg-cream/95 px-5 py-3.5 backdrop-blur-md md:hidden">
        <OpenSeatLogo size="sm" />
        {snapshot && (
          <span className="text-xs font-medium text-charcoal-muted">
            {snapshot.profile.neighborhood}
          </span>
        )}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 pb-24 md:pb-12">
        <div className="mx-auto w-full max-w-4xl px-5 py-7 sm:px-8 md:px-12 md:py-10">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sand/70 bg-cream/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors ${
                  isActive
                    ? 'font-bold text-terracotta'
                    : 'font-medium text-charcoal-muted hover:text-charcoal'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.25]' : ''}`} />
                <span>{label}</span>
                {id === 'tables' && pendingIncomingCount > 0 && (
                  <span className="absolute right-4 top-1.5 h-2 w-2 rounded-full bg-terracotta" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
