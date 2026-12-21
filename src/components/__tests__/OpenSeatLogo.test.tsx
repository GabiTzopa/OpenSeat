import { render, screen } from '@testing-library/react';
import { OpenSeatLogo } from '../OpenSeatLogo';

describe('OpenSeatLogo', () => {
  it('renders the geometric open-seat SVG emblem and wordmark by default', () => {
    render(<OpenSeatLogo />);
    expect(screen.getByRole('img', { name: /OpenSeat logo/i })).toBeInTheDocument();
    expect(screen.getByText('OpenSeat')).toBeInTheDocument();
  });

  it('hides the wordmark when showWordmark is false', () => {
    render(<OpenSeatLogo showWordmark={false} size="lg" />);
    expect(screen.getByRole('img', { name: /OpenSeat logo/i })).toBeInTheDocument();
    expect(screen.queryByText('OpenSeat')).not.toBeInTheDocument();
  });
});
