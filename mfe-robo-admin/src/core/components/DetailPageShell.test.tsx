import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DetailPageShell } from './DetailPageShell';

vi.mock('react-router', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('DetailPageShell', () => {
  it('renders loading state', () => {
    const { container } = render(
      <DetailPageShell
        isLoading={true}
        notFound={false}
        title="Item Detail"
        backLabel="Items"
        backPath="/items"
        notFoundMessage="Item not found."
      >
        <div>Content</div>
      </DetailPageShell>,
    );
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders not found state', () => {
    render(
      <DetailPageShell
        isLoading={false}
        notFound={true}
        title="Item Detail"
        backLabel="Items"
        backPath="/items"
        notFoundMessage="Item not found."
      >
        <div>Content</div>
      </DetailPageShell>,
    );
    expect(screen.getAllByText('Not Found').length).toBeGreaterThan(0);
    expect(screen.getByText('Item not found.')).toBeInTheDocument();
  });

  it('renders children when loaded', () => {
    render(
      <DetailPageShell
        isLoading={false}
        notFound={false}
        title="Item Detail"
        backLabel="Items"
        backPath="/items"
        notFoundMessage="Item not found."
      >
        <div>Content</div>
      </DetailPageShell>,
    );
    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getAllByText('Item Detail').length).toBeGreaterThan(0);
  });

  it('renders actions', () => {
    render(
      <DetailPageShell
        isLoading={false}
        notFound={false}
        title="Item"
        backLabel="Items"
        backPath="/items"
        notFoundMessage="Not found"
        actions={<button>Edit</button>}
      >
        <div>Content</div>
      </DetailPageShell>,
    );
    expect(screen.getByText('Edit')).toBeInTheDocument();
  });

  it('renders custom detailLabel in breadcrumb', () => {
    render(
      <DetailPageShell
        isLoading={false}
        notFound={false}
        title="Item Detail"
        backLabel="Items"
        backPath="/items"
        detailLabel="Custom Label"
        notFoundMessage="Not found"
      >
        <div>Content</div>
      </DetailPageShell>,
    );
    expect(screen.getByText('Custom Label')).toBeInTheDocument();
  });
});
