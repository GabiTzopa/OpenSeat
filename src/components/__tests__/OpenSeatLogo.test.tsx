import { render, screen } from '@testing-library/react';
import { OpenSeatLogo } from '../OpenSeatLogo';

describe('OpenSeatLogo', () => {
  it('renders the geometric open-seat SVG emblem with bounded dimensions and wordmark by default', () => {
    render(<OpenSeatLogo />);
    const svg = screen.getByRole('img', { name: /OpenSeat logo/i });
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('width', '40');
    expect(svg).toHaveAttribute('height', '40');
    expect(screen.getByText('OpenSeat')).toBeInTheDocument();
  });

  it('hides the wordmark when showWordmark is false', () => {
    render(<OpenSeatLogo showWordmark={false} size="lg" />);
    const svg = screen.getByRole('img', { name: /OpenSeat logo/i });
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('width', '56');
    expect(svg).toHaveAttribute('height', '56');
    expect(screen.queryByText('OpenSeat')).not.toBeInTheDocument();
  });
});
