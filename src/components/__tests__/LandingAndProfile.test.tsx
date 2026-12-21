import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OpenSeatProvider, useOpenSeat } from '../../context/OpenSeatContext';
import { LandingScreen } from '../LandingScreen';
import { ProfileView } from '../ProfileView';

function TestFlow() {
  const { hasEnteredApp, snapshot, loading } = useOpenSeat();
  if (loading || !snapshot) return <div>Loading...</div>;
  return hasEnteredApp ? <ProfileView /> : <LandingScreen />;
}

describe('LandingScreen and ProfileView', () => {
  it('displays exact OpenSeat copy on landing, enters app on CTA, and lets user update profile & reset demo', async () => {
    const user = userEvent.setup();
    render(
      <OpenSeatProvider>
        <TestFlow />
      </OpenSeatProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    expect(screen.getByText('OpenSeat')).toBeInTheDocument();
    expect(
      screen.getByText('Meet your person at the table.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Skip the interview. Pull up a chair.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Pull up a chair/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Explore Open Seats/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Pull up a chair/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Your name/i)).toHaveValue('Jordan Alvarez');
    });

    const nameInput = screen.getByLabelText(/Your name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Jordan Rivera');
    await user.click(screen.getByRole('button', { name: /Save profile/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Your name/i)).toHaveValue('Jordan Rivera');
    });

    await user.click(screen.getByRole('button', { name: /Reset demo data/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Your name/i)).toHaveValue('Jordan Alvarez');
    });
  });
});
