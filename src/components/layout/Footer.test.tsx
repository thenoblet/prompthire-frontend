import { render, screen } from '@testing-library/react';
import Footer from './Footer';

describe('Footer', () => {
  it('renders the wordmark, description, and product/about columns', () => {
    render(<Footer />);
    expect(screen.getByText('PromptHire')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'generator' })).toHaveAttribute('href', '#generator');
    expect(screen.getByRole('link', { name: 'how it works' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contact' })).toHaveAttribute(
      'href',
      'mailto:hi@prompthire.dev',
    );
  });

  it('renders the bottom stamp', () => {
    render(<Footer />);
    expect(screen.getByText(/© 2026 PromptHire/)).toBeInTheDocument();
    expect(screen.getByText(/made with claude-haiku-4-5/)).toBeInTheDocument();
  });
});
