import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OpenSeatProvider, useOpenSeat } from '../../context/OpenSeatContext';
import { DiscoverView } from '../DiscoverView';
import { ToastBanner } from '../ToastBanner';

function DiscoverHarness() {
  const { loading, snapshot, activeTab } = useOpenSeat();
  if (loading || !snapshot) return <div>Loading...</div>;
  return (
    <div>
      <div data-testid="current-tab">{activeTab}</div>
      <DiscoverView />
      <ToastBanner />
    </div>
  );
}

describe('DiscoverView', () => {
  it('filters tables with quick chips and toggles between Deck and List modes', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <DiscoverHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Deck mode shows single top card initially ("Bowling at 8 PM")
    expect(screen.getByText('Bowling at 8 PM')).toBeInTheDocument();
    expect(
      screen.queryByText('Sunday pour-over & bookstore wander'),
    ).not.toBeInTheDocument();

    // Switch to List mode -> all non-full, non-requested tables appear
    await user.click(screen.getByRole('button', { name: /^List$/i }));
    expect(
      screen.getByText('Sunday pour-over & bookstore wander'),
    ).toBeInTheDocument();
    expect(screen.getByText('Late-night ramen')).toBeInTheDocument();

    // Filter by Tonight -> Sunday pour-over disappears, Late-night ramen stays
    await user.click(screen.getByRole('button', { name: /^Tonight$/i }));
    expect(screen.getByText('Late-night ramen')).toBeInTheDocument();
    expect(
      screen.queryByText('Sunday pour-over & bookstore wander'),
    ).not.toBeInTheDocument();

    // Filter by +1 Welcome -> Late-night ramen (solo only) disappears, Bowling stays
    await user.click(screen.getByRole('button', { name: /^\+1 Welcome$/i }));
    expect(screen.getByText('Bowling at 8 PM')).toBeInTheDocument();
    expect(screen.queryByText('Late-night ramen')).not.toBeInTheDocument();
  });

  it('opens RequestSeatModal, blocks +1 when only 1 seat remains, and submits a seat request', async () => {
    // Set table-coffee to 1 open seat remaining while keeping +1 welcome true
    window.localStorage.setItem(
      'openseat_mvp_state_v1',
      JSON.stringify(
        await (async () => {
          const { createSeedSnapshot } = await import('../../data/seedData');
          const seed = createSeedSnapshot();
          const coffee = seed.tables.find((t) => t.id === 'table-coffee');
          if (coffee) coffee.openSeatsRemaining = 1;
          return seed;
        })(),
      ),
    );

    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <DiscoverHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^List$/i }));

    const coffeeCard = screen
      .getByText('Sunday pour-over & bookstore wander')
      .closest('article');
    expect(coffeeCard).not.toBeNull();

    await user.click(
      within(coffeeCard!).getByRole('button', { name: /Request a seat/i }),
    );

    const modal = screen.getByRole('dialog');
    expect(
      within(modal).getByText(/Your go-to coffee order\?/i),
    ).toBeInTheDocument();
    expect(
      within(modal).getByText(/1 open seat left — solo only/i),
    ).toBeInTheDocument();
    const pairBtn = within(modal).getByRole('button', {
      name: /Requesting as a pair/i,
    });
    expect(pairBtn).toBeDisabled();

    await user.type(
      within(modal).getByPlaceholderText(/Answer in 1 line/i),
      'Double oat cortado!',
    );
    await user.type(
      within(modal).getByPlaceholderText(/Why you should sit with us/i),
      'Always early and love book recs.',
    );
    await user.click(
      within(modal).getByRole('button', { name: /Send seat request/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Seat requested/i)).toBeInTheDocument();
  });

  it('filters expired tables out of Discover and shows calm countdowns on active tables', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <DiscoverHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^List$/i }));
    expect(
      screen.queryByText('Early morning espresso run'),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Starts in 3h/i)).toBeInTheDocument();
    expect(screen.getByText(/Closing soon/i)).toBeInTheDocument();
  });

  it('shows own hosted table with "Hosting · Your Table" and "Manage in My Tables" instead of Request a seat', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <DiscoverHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^List$/i }));
    const hostedCard = screen
      .getByText('Thursday trivia at The Attic')
      .closest('article');
    expect(hostedCard).not.toBeNull();

    expect(
      within(hostedCard!).getByText(/Hosting · Your Table/i),
    ).toBeInTheDocument();
    expect(
      within(hostedCard!).getByRole('button', { name: /Manage in My Tables/i }),
    ).toBeInTheDocument();
    expect(
      within(hostedCard!).queryByRole('button', { name: /Request a seat/i }),
    ).not.toBeInTheDocument();

    await user.click(
      within(hostedCard!).getByRole('button', { name: /Manage in My Tables/i }),
    );
    expect(screen.getByTestId('current-tab').textContent).toBe('tables');
  });

  it('resets Deck swipe drag offset when pointer leaves the card without pointerUp', async () => {
    render(
      <OpenSeatProvider>
        <DiscoverHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    const cardWrapper = screen
      .getByText('Bowling at 8 PM')
      .closest('div[style]') as HTMLElement;
    expect(cardWrapper).not.toBeNull();

    fireEvent(
      cardWrapper,
      new MouseEvent('pointerdown', { bubbles: true, clientX: 200 }),
    );
    fireEvent(
      cardWrapper,
      new MouseEvent('pointermove', { bubbles: true, clientX: 260 }),
    );
    expect(cardWrapper.style.transform).toContain('translateX(60px)');

    fireEvent.pointerOut(cardWrapper);
    expect(cardWrapper.style.transform).toContain('translateX(0px)');
  });
});
