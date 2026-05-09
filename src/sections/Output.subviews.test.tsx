import { render, screen, fireEvent } from '@testing-library/react';
import {
  EmptyState,
  LoadingState,
  ErrorState,
  ResultsList,
} from './Output.subviews';

describe('EmptyState', () => {
  it('shows the headline and prompt', () => {
    render(<EmptyState />);
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
    expect(screen.getByText(/Enter a role above/)).toBeInTheDocument();
  });
});

describe('LoadingState', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('renders the role being generated', () => {
    render(<LoadingState role="Senior backend engineer" startedAt={performance.now()} />);
    expect(screen.getByText(/Senior backend engineer/)).toBeInTheDocument();
  });

  it('renders three skeleton cards', () => {
    const { container } = render(<LoadingState role="x" startedAt={performance.now()} />);
    expect(container.querySelectorAll('.q.sk')).toHaveLength(3);
  });
});

describe('ErrorState', () => {
  it('renders the message and fires onRetry on Retry click', () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        role="x"
        message="upstream timeout"
        code="UPSTREAM"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText(/Couldn't generate questions for "x"/)).toBeInTheDocument();
    expect(screen.getByText(/upstream timeout/)).toBeInTheDocument();
    expect(screen.getByText('UPSTREAM')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('ResultsList', () => {
  const items = [
    { category: 'A', question: 'Q1?', rationale: 'R1' },
    { category: 'B', question: 'Q2?', rationale: 'R2' },
    { category: 'C', question: 'Q3?', rationale: 'R3' },
  ];

  it('renders each question with category, text, rationale', () => {
    render(<ResultsList role="x" items={items} onCopy={vi.fn()} onRegen={vi.fn()} />);
    expect(screen.getByText('Q1?')).toBeInTheDocument();
    expect(screen.getByText('R2')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('calls onCopy with the question text on click', () => {
    const onCopy = vi.fn();
    render(<ResultsList role="x" items={items} onCopy={onCopy} onRegen={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: /copy/i })[0]);
    expect(onCopy).toHaveBeenCalledWith('Q1?');
  });

  it('calls onRegen on Regenerate click', () => {
    const onRegen = vi.fn();
    render(<ResultsList role="x" items={items} onCopy={vi.fn()} onRegen={onRegen} />);
    fireEvent.click(screen.getByRole('button', { name: /regenerate/i }));
    expect(onRegen).toHaveBeenCalledOnce();
  });
});
