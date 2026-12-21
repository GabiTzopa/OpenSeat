import { AppShell } from './components/AppShell';
import { CreateTableView } from './components/CreateTableView';
import { DiscoverView } from './components/DiscoverView';
import { LandingScreen } from './components/LandingScreen';
import { MyTablesView } from './components/MyTablesView';
import { OpenSeatLogo } from './components/OpenSeatLogo';
import { ProfileView } from './components/ProfileView';
import { ToastBanner } from './components/ToastBanner';
import { OpenSeatProvider, useOpenSeat } from './context/OpenSeatContext';

function OpenSeatWorkspace() {
  const { loading, hasEnteredApp, activeTab } = useOpenSeat();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream">
        <OpenSeatLogo size="lg" />
        <p className="text-sm font-medium text-charcoal-muted">
          Setting the table...
        </p>
      </div>
    );
  }

  if (!hasEnteredApp) {
    return (
      <>
        <LandingScreen />
        <ToastBanner />
      </>
    );
  }

  return (
    <AppShell>
      {activeTab === 'discover' && <DiscoverView />}
      {activeTab === 'host' && <CreateTableView />}
      {activeTab === 'tables' && <MyTablesView />}
      {activeTab === 'profile' && <ProfileView />}
      <ToastBanner />
    </AppShell>
  );
}

export function App() {
  return (
    <OpenSeatProvider>
      <OpenSeatWorkspace />
    </OpenSeatProvider>
  );
}

export default App;
