import { render, screen, fireEvent } from '@testing-library/react';
import Generator from './Generator';

describe('Generator', () => {
  it('does not call onSubmit when input is empty or whitespace', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    fireEvent.submit(screen.getByRole('button', { name: /generate/i }).closest('form')!);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with trimmed role on submit', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    const input = screen.getByLabelText('JOB_TITLE') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '  Senior backend engineer  ' } });
    fireEvent.submit(input.closest('form')!);
    expect(onSubmit).toHaveBeenCalledWith('Senior backend engineer');
  });

  it('quick-fill chips populate the input', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    const chips = screen.getAllByRole('button').filter((b) => b.hasAttribute('data-fill'));
    expect(chips.length).toBeGreaterThan(0);
    fireEvent.click(chips[0]);
    const input = screen.getByLabelText('JOB_TITLE') as HTMLInputElement;
    expect(input.value).toBe(chips[0].getAttribute('data-fill'));
  });

  it('disables the submit button when loading is true', () => {
    render(<Generator onSubmit={vi.fn()} loading={true} />);
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });
});
