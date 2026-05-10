import { render, screen } from '@testing-library/react';
import Navbar from './Navbar';

describe('Navbar', () => {
  it('renders the wordmark and brand text', () => {
    const { container } = render(<Navbar />);
    expect(screen.getByText('PromptHire')).toBeInTheDocument();
    expect(container.querySelector('.glyph')).toBeInTheDocument();
  });

  it('renders the build chip and github trigger', () => {
    render(<Navbar />);
    expect(screen.getByText(/v0\.3 · public beta/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /github/i })).toBeInTheDocument();
  });

  it('uses sticky positioning via the .nav class', () => {
    const { container } = render(<Navbar />);
    expect(container.querySelector('nav.nav')).toBeInTheDocument();
  });
});
