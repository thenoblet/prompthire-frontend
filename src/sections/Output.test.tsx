import { render, screen, fireEvent } from '@testing-library/react';
import Output from './Output';
import type { OutputState } from './Output.types';

const baseProps = {
  onRetry: vi.fn(),
  onRegen: vi.fn(),
  onCopy: vi.fn(),
};

describe('Output', () => {
  it('renders the empty state and the idle / awaiting input label', () => {
    render(<Output state={{ kind: 'empty' }} {...baseProps} />);
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
    expect(screen.getByText(/idle/)).toBeInTheDocument();
    expect(screen.getByText(/awaiting input/)).toBeInTheDocument();
  });

  it('renders the loading state with skeleton cards', () => {
    const state: OutputState = { kind: 'loading', role: 'x', startedAt: performance.now() };
    const { container } = render(<Output state={state} {...baseProps} />);
    expect(container.querySelectorAll('.q.sk')).toHaveLength(3);
    expect(screen.getAllByText(/generating/).length).toBeGreaterThan(0);
  });

  it('renders the error state and routes Retry to onRetry', () => {
    const onRetry = vi.fn();
    render(
      <Output
        state={{ kind: 'error', role: 'x', message: 'oops', code: 'X' }}
        onRetry={onRetry}
        onRegen={vi.fn()}
        onCopy={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders the results state and routes Regenerate to onRegen', () => {
    const onRegen = vi.fn();
    render(
      <Output
        state={{
          kind: 'results',
          role: 'x',
          items: [
            { category: 'A', question: 'Q1', rationale: 'R1' },
            { category: 'B', question: 'Q2', rationale: 'R2' },
            { category: 'C', question: 'Q3', rationale: 'R3' },
          ],
        }}
        onRetry={vi.fn()}
        onRegen={onRegen}
        onCopy={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /regenerate/i }));
    expect(onRegen).toHaveBeenCalledOnce();
  });

  it('marks the state container with role=status and aria-live=polite', () => {
    const { container } = render(<Output state={{ kind: 'empty' }} {...baseProps} />);
    const live = container.querySelector('[role="status"]');
    expect(live).toBeInTheDocument();
    expect(live).toHaveAttribute('aria-live', 'polite');
  });
});
