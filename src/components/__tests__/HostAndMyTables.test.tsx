import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OpenSeatProvider, useOpenSeat } from '../../context/OpenSeatContext';
import { CreateTableView } from '../CreateTableView';
import { MyTablesView } from '../MyTablesView';
import { DiscoverView } from '../DiscoverView';
import { ToastBanner } from '../ToastBanner';

function AppTestHarness() {
  const { loading, snapshot, activeTab, setActiveTab } = useOpenSeat();
  if (loading || !snapshot) return <div>Loading...</div>;
  return (
    <div>
      <button onClick={() => setActiveTab('discover')}>Nav Discover</button>
      <button onClick={() => setActiveTab('host')}>Nav Host</button>
      <button onClick={() => setActiveTab('tables')}>Nav Tables</button>
      {activeTab === 'discover' && <DiscoverView />}
      {activeTab === 'host' && <CreateTableView />}
      {activeTab === 'tables' && <MyTablesView />}
      <ToastBanner />
    </div>
  );
}

describe('CreateTableView, MyTablesView, and TableChatDrawer', () => {
  it('validates CreateTableView inline and adds a new table into Discover and My Tables', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <AppTestHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByText('Nav Host'));

    // Submitting blank title shows inline validation
    await user.click(screen.getByRole('button', { name: /Open this table/i }));
    expect(
      screen.getByText(/Please add a plan title/i),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Plan title/i),
      'Vinyl & vermouth night',
    );
    await user.clear(screen.getByLabelText(/Neighborhood/i));
    await user.type(screen.getByLabelText(/Neighborhood/i), 'Hayes Valley');
    await user.click(screen.getByRole('button', { name: '3' }));
    await user.click(screen.getByRole('button', { name: /Open this table/i }));

    await waitFor(() => {
      expect(screen.getByText('Vinyl & vermouth night')).toBeInTheDocument();
    });

    // Also present in My Tables Hosting tab
    await user.click(screen.getByText('Nav Tables'));
    await user.click(screen.getByRole('tab', { name: /Hosting/i }));
    expect(screen.getByText('Vinyl & vermouth night')).toBeInTheDocument();
  });

  it('shows Pending, Claimed, and Seated / You\'re in pills, accepts incoming requests, and opens Group Chat for Seated tables', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <AppTestHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByText('Nav Tables'));

    // Attending status pills visible
    expect(screen.getByText(/Seated · You're in/i)).toBeInTheDocument();
    expect(screen.getByText('Claimed')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();

    // Open Group Chat on the Seated table ("Sunset dumplings & oolong tea")
    const seatedCard = screen
      .getByText('Sunset dumplings & oolong tea')
      .closest('article');
    expect(seatedCard).not.toBeNull();
    await user.click(seatedCard!);

    const chatDialog = screen.getByRole('dialog');
    expect(
      within(chatDialog).getByText(/Sunset dumplings & oolong tea/i),
    ).toBeInTheDocument();

    const input = within(chatDialog).getByPlaceholderText(
      /Message the table/i,
    );
    // Blank submit is ignored
    await user.type(input, '   ');
    await user.click(within(chatDialog).getByRole('button', { name: /Send/i }));
    expect(within(chatDialog).queryByText('   ')).not.toBeInTheDocument();

    // Real message appends cleanly
    await user.clear(input);
    await user.type(input, 'Running 5 mins early, grabbing seats!');
    await user.click(within(chatDialog).getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(
        within(chatDialog).getByText('Running 5 mins early, grabbing seats!'),
      ).toBeInTheDocument();
    });

    // Share plan and "I'm here" safety shortcuts
    await user.click(
      within(chatDialog).getByRole('button', { name: /Share plan/i }),
    );
    expect(
      within(chatDialog).getByText(/Ready to send to a friend:/i),
    ).toBeInTheDocument();

    await user.click(
      within(chatDialog).getByRole('button', { name: /I'm here/i }),
    );
    await waitFor(() => {
      expect(
        within(chatDialog).getByText(/Just pulled up to the table/i),
      ).toBeInTheDocument();
    });

    await user.click(
      within(chatDialog).getByRole('button', { name: /Close chat/i }),
    );

    // Switch to Hosting tab to see icebreaker, vouch, reliability, and accept Liam Patel
    await user.click(screen.getByRole('tab', { name: /Hosting/i }));
    expect(
      screen.getByText(/Reliable regular · 4\/4 showed up/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Hannah is the funniest person/i),
    ).toBeInTheDocument();

    // Mark attendance for Chloe Kim
    const attendanceGroup = screen.getByRole('group', {
      name: /Mark attendance for Chloe Kim/i,
    });
    await user.click(
      within(attendanceGroup).getByRole('button', { name: /Showed up/i }),
    );

    const liamRequest = screen.getByText(/Liam Patel/i).closest('div[data-request-card]');
    expect(liamRequest).not.toBeNull();
    await user.click(
      within(liamRequest as HTMLElement).getByRole('button', {
        name: /^Accept$/i,
      }),
    );

    await waitFor(() => {
      expect(screen.getByText(/You're in!/i)).toBeInTheDocument();
    });

    // Since table-host-1 now has 0 open seats, it drops out of Discover
    await user.click(screen.getByText('Nav Discover'));
    await user.click(screen.getByRole('button', { name: /^List$/i }));
    expect(
      screen.queryByText('Thursday trivia at The Attic'),
    ).not.toBeInTheDocument();
  });

  it('shows seeded participant Chloe Kim in Seated pills and lets host confirm incoming Claimed requests', async () => {
    // Seed an incoming Claimed request on table-host-1
    const { createSeedSnapshot } = await import('../../data/seedData');
    const seed = createSeedSnapshot();
    seed.requests.push({
      id: 'req-claimed-guest',
      tableId: 'table-host-1',
      requesterId: 'user-elise',
      requesterName: 'Elise Navarro',
      requesterAge: 28,
      requesterVibe: 'Pub quiz music round ringer.',
      avatarInitials: 'EN',
      avatarColor: '#9B6A24',
      note: 'Claimed a spot!',
      bringingPlusOne: null,
      seatsRequested: 1,
      status: 'Claimed',
      createdAt: '2026-12-21T00:15:00.000Z',
    });
    window.localStorage.setItem('openseat_mvp_state_v2', JSON.stringify(seed));

    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <AppTestHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByText('Nav Tables'));
    await user.click(screen.getByRole('tab', { name: /Hosting/i }));

    // Chloe Kim appears in Seated pills
    expect(screen.getByText('Chloe Kim')).toBeInTheDocument();

    // Incoming Claimed request from Elise appears with Confirm Seated button
    const eliseCard = screen
      .getByText(/Elise Navarro/i)
      .closest('div[data-request-card]') as HTMLElement;
    expect(eliseCard).not.toBeNull();
    expect(within(eliseCard).getByText('Claimed')).toBeInTheDocument();
    await user.click(
      within(eliseCard).getByRole('button', { name: /Confirm Seated/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/You're in!/i)).toBeInTheDocument();
    });
  });

  it('surfaces inline error in TableChatDrawer if sendMessage rejects instead of throwing unhandled rejection', async () => {
    const user = userEvent.setup();
    const { MockTableService } = await import('../../services/tableService');
    const failingService = new MockTableService();
    failingService.sendMessage = async () => {
      throw new Error('Network unavailable');
    };

    render(
      <OpenSeatProvider service={failingService}>
        <AppTestHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByText('Nav Tables'));
    const seatedCard = screen
      .getByText('Sunset dumplings & oolong tea')
      .closest('article');
    await user.click(seatedCard!);

    const chatDialog = screen.getByRole('dialog');
    await user.type(
      within(chatDialog).getByPlaceholderText(/Message the table/i),
      'Test message',
    );
    await user.click(within(chatDialog).getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(
        within(chatDialog).getByText(/Network unavailable/i),
      ).toBeInTheDocument();
    });
  });

  it('opens Next Round check-in on an ended Table and unlocks a mutual 1-on-1 Table', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <AppTestHarness />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    await user.click(screen.getByText('Nav Tables'));

    const endedCard = screen
      .getByText('Coffee & vinyl swap at Four Barrel')
      .closest('article');
    expect(endedCard).not.toBeNull();
    await user.click(endedCard!);

    const nextRoundDialog = screen.getByRole('dialog');
    expect(
      within(nextRoundDialog).getByText(
        /Who would you grab a 1-on-1 coffee with\?/i,
      ),
    ).toBeInTheDocument();

    await user.click(
      within(nextRoundDialog).getByRole('button', { name: /Maya Lin/i }),
    );
    await user.click(
      within(nextRoundDialog).getByRole('button', { name: /Save Next Round/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/You're in — Mutual 1-on-1 Table unlocked!/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('1-on-1 Coffee with Maya Lin'),
    ).toBeInTheDocument();
  });
});
