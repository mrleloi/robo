import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PageHeader } from './PageHeader';

vi.mock('react-router', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('PageHeader', () => {
  it('renders title', () => {
    render(<PageHeader title="Test Page" />);
    expect(screen.getByText('Test Page')).toBeInTheDocument();
  });

  it('renders description', () => {
    render(<PageHeader title="Test" description="A description" />);
    expect(screen.getByText('A description')).toBeInTheDocument();
  });

  it('renders actions', () => {
    render(<PageHeader title="Test" actions={<button>Action</button>} />);
    expect(screen.getByText('Action')).toBeInTheDocument();
  });

  it('renders breadcrumbs with links', () => {
    render(
      <PageHeader
        title="Detail"
        breadcrumbs={[{ label: 'Home', path: '/' }, { label: 'Current' }]}
      />,
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
  });
});
