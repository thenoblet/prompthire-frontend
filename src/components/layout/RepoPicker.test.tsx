import { render, screen, fireEvent } from '@testing-library/react';
import RepoPicker from './RepoPicker';
import Navbar from './Navbar';

describe('RepoPicker', () => {
  it('renders nothing when closed', () => {
    const { container } = render(<RepoPicker open={false} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders both repo links when open with correct hrefs and rel/target', () => {
    render(<RepoPicker open={true} onClose={vi.fn()} />);
    const fe = screen.getByRole('link', { name: /prompthire-frontend/i });
    const be = screen.getByRole('link', { name: /prompthire-backend/i });
    expect(fe).toHaveAttribute('href', 'https://github.com/thenoblet/prompthire-frontend');
    expect(be).toHaveAttribute('href', 'https://github.com/thenoblet/prompthire-backend');
    expect(fe).toHaveAttribute('target', '_blank');
    expect(fe).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('calls onClose when ESC is pressed', () => {
    const onClose = vi.fn();
    render(<RepoPicker open={true} onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = vi.fn();
    render(<RepoPicker open={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('opens from the navbar github trigger', () => {
    render(<Navbar />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /github/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /prompthire-frontend/i })).toBeInTheDocument();
  });
});
