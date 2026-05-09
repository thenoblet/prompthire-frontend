import { render, screen } from '@testing-library/react';
import Crumb from './Crumb';

describe('Crumb', () => {
  it('renders segments, current path, and stamp', () => {
    render(
      <Crumb
        segments={['home']}
        current="generator"
        stamp="May 9, 2026 · model: claude-haiku-4-5"
      />,
    );
    expect(screen.getByText('home')).toBeInTheDocument();
    expect(screen.getByText('generator')).toBeInTheDocument();
    expect(screen.getByText('May 9, 2026 · model: claude-haiku-4-5')).toBeInTheDocument();
  });

  it('inserts separators between segments', () => {
    const { container } = render(
      <Crumb segments={['home', 'tools']} current="generator" stamp="x" />,
    );
    expect(container.querySelectorAll('.sep')).toHaveLength(2);
  });
});
