import { render, screen } from '@testing-library/react';
import Container from './Container';

describe('Container', () => {
  it('wraps children in a max-width centered element', () => {
    render(
      <Container>
        <p>hello</p>
      </Container>,
    );
    const el = screen.getByText('hello').parentElement!;
    expect(el).toHaveClass('mx-auto');
    expect(el).toHaveClass('max-w-wrap');
    expect(el).toHaveClass('px-4');
    expect(el).toHaveClass('sm:px-6');
    expect(el).toHaveClass('md:px-7');
  });

  it('accepts an additional className', () => {
    render(
      <Container className="bg-paper-2">
        <span>x</span>
      </Container>,
    );
    expect(screen.getByText('x').parentElement!).toHaveClass('bg-paper-2');
  });
});
