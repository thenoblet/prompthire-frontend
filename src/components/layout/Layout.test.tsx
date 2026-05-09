import { render, screen } from '@testing-library/react';
import Layout from './Layout';

describe('Layout', () => {
  it('renders Navbar, children inside <main>, and Footer', () => {
    render(
      <Layout>
        <p>page-content</p>
      </Layout>,
    );
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument(); // <footer>
    expect(screen.getByRole('main')).toContainHTML('<p>page-content</p>');
  });
});
