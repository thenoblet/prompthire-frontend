import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Home from './Home';

vi.mock('@/lib/generator', async () => {
  const actual = await vi.importActual<typeof import('@/lib/generator')>('@/lib/generator');
  return {
    ...actual,
    generateQuestions: vi.fn(),
  };
});

import { generateQuestions } from '@/lib/generator';

const happyPayload = {
  questions: [
    { category: 'A', question: 'Q1?', rationale: 'R1' },
    { category: 'B', question: 'Q2?', rationale: 'R2' },
    { category: 'C', question: 'Q3?', rationale: 'R3' },
  ],
};

describe('Home', () => {
  beforeEach(() => {
    vi.mocked(generateQuestions).mockReset();
  });

  it('happy path: typing a role and submitting renders three results', async () => {
    vi.mocked(generateQuestions).mockResolvedValue(happyPayload);

    render(<Home />);
    fireEvent.change(screen.getByLabelText('JOB_TITLE'), {
      target: { value: 'Senior backend engineer' },
    });
    fireEvent.submit(screen.getByLabelText('JOB_TITLE').closest('form')!);

    await waitFor(() => expect(screen.getByText('Q1?')).toBeInTheDocument());
    expect(screen.getByText('Q2?')).toBeInTheDocument();
    expect(screen.getByText('Q3?')).toBeInTheDocument();
    expect(screen.getByText(/ready/)).toBeInTheDocument();
  });

  it('error path: rejected fetch shows the error card with retry', async () => {
    const { GeneratorError } = await vi.importActual<typeof import('@/lib/generator')>(
      '@/lib/generator',
    );
    vi.mocked(generateQuestions).mockRejectedValue(
      new GeneratorError('upstream timeout', { status: 500, code: 'UPSTREAM' }),
    );

    render(<Home />);
    fireEvent.change(screen.getByLabelText('JOB_TITLE'), {
      target: { value: 'Senior backend engineer' },
    });
    fireEvent.submit(screen.getByLabelText('JOB_TITLE').closest('form')!);

    await waitFor(() =>
      expect(screen.getByText(/Couldn't generate questions/)).toBeInTheDocument(),
    );
    expect(screen.getByText(/upstream timeout/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
