import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OpenSeatProvider, useOpenSeat } from '../OpenSeatContext';
import { AppShell } from '../../components/AppShell';
import { ToastBanner } from '../../components/ToastBanner';

function Harness() {
  const {
    snapshot,
    loading,
    discoverTables,
    activeTab,
    toasts,
    setActiveTab,
    skipTable,
    resetSkipped,
    respondToRequest,
    createTable,
  } = useOpenSeat();

  if (loading || !snapshot) return <div>Loading...</div>;

  return (
    <AppShell>
      <div data-testid="active-tab">{activeTab}</div>
      <div data-testid="discover-count">{discoverTables.length}</div>
      <button onClick={() => skipTable('table-bowling')}>Skip bowling</button>
      <button onClick={() => resetSkipped()}>Reset skipped</button>
      <button onClick={() => respondToRequest('req-incoming-2', 'Seated')}>
        Accept Sora
      </button>
      <button
        onClick={() =>
          createTable({
            title: 'Late-night gelato',
            vibe: 'Food & Late Night',
            dateTimeLabel: 'Tonight · 10:00 PM',
            isTonight: true,
            neighborhood: 'North Beach',
            openSeatsTotal: 2,
            plusOneWelcome: true,
          })
        }
      >
        Host gelato
      </button>
      <button onClick={() => setActiveTab('tables')}>Go tables</button>
      <ToastBanner />
      {toasts.map((t) => (
        <span key={t.id} data-testid="toast-title">
          {t.title}
        </span>
      ))}
    </AppShell>
  );
}

describe('OpenSeatContext & AppShell', () => {
  it('updates seated status with celebratory "You\'re in!" toast, supports skip/reset, and creates tables', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <Harness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    const initialCount = Number(
      screen.getByTestId('discover-count').textContent,
    );
    expect(initialCount).toBeGreaterThanOrEqual(6);

    await user.click(screen.getByText('Skip bowling'));
    expect(Number(screen.getByTestId('discover-count').textContent)).toBe(
      initialCount - 1,
    );

    await user.click(screen.getByText('Reset skipped'));
    expect(Number(screen.getByTestId('discover-count').textContent)).toBe(
      initialCount,
    );

    await user.click(screen.getByText('Accept Sora'));
    await waitFor(() => {
      expect(screen.getAllByText(/You're in!/i).length).toBeGreaterThan(0);
    });

    await user.click(screen.getByText('Host gelato'));
    await waitFor(() => {
      expect(Number(screen.getByTestId('discover-count').textContent)).toBe(
        initialCount + 1,
      );
    });

    // AppShell renders navigation items
    expect(screen.getAllByText('Discover').length).toBeGreaterThan(0);
    expect(screen.getAllByText('My Tables').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Profile').length).toBeGreaterThan(0);
  });
});
