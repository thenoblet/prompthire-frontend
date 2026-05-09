import { render, screen } from '@testing-library/react';
import Footer from './Footer';

describe('Footer', () => {
  it('renders the brand lockup, description, and three column headings', () => {
    render(<Footer />);
    expect(screen.getByText('PromptHire')).toBeInTheDocument();
    expect(
      screen.getByText(/A tiny tool for thoughtful first-round interviews/),
    ).toBeInTheDocument();
    expect(screen.getByText('PRODUCT')).toBeInTheDocument();
    expect(screen.getByText('RESOURCES')).toBeInTheDocument();
    expect(screen.getByText('COMPANY')).toBeInTheDocument();
  });

  it('renders the column links with the right destinations', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'Generator' })).toHaveAttribute('href', '#generator');
    expect(screen.getByRole('link', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      'mailto:hi@prompthire.dev',
    );
  });

  it('renders the big footer wordmark with one span per character', () => {
    const { container } = render(<Footer />);
    const wordmark = container.querySelector('.foot-wordmark');
    expect(wordmark).toBeInTheDocument();
    expect(wordmark).toHaveAttribute('aria-label', 'prompthire');
    expect(wordmark!.querySelectorAll('.ltr')).toHaveLength('prompthire.'.length);
  });

  it('renders the bottom stamp', () => {
    render(<Footer />);
    expect(screen.getByText(/© 2026 PromptHire/)).toBeInTheDocument();
    expect(screen.getByText(/made with claude-haiku-4-5/)).toBeInTheDocument();
  });
});
