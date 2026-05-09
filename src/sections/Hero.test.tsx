import { render, screen } from '@testing-library/react';
import Hero from './Hero';

describe('Hero', () => {
  it('renders the title and emphasis word', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Interview questions, written for the role\./,
    );
    expect(screen.getByText('written')).toHaveClass('mark');
  });

  it('renders the dek paragraph', () => {
    render(<Hero />);
    expect(screen.getByText(/Type a job title/)).toBeInTheDocument();
  });

  it('renders the four hero-meta rows', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.hero-meta > div')).toHaveLength(4);
    expect(screen.getByText('built for')).toBeInTheDocument();
    expect(screen.getByText('output')).toBeInTheDocument();
    expect(screen.getByText('model')).toBeInTheDocument();
    expect(screen.getByText('cost')).toBeInTheDocument();
  });

  it('marks the decorative pitch aside as aria-hidden', () => {
    const { container } = render(<Hero />);
    expect(container.querySelector('aside.pitch')).toHaveAttribute('aria-hidden', 'true');
  });
});
