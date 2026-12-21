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

    // Also present in My Tables Hosting
    await user.click(screen.getByText('Nav Tables'));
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

    await user.click(
      within(chatDialog).getByRole('button', { name: /Close chat/i }),
    );

    // Accept Liam Patel (+1 Hannah -> takes remaining 2 seats on table-host-1)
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
});
