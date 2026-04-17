import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PendingQueue } from './PendingQueue';

describe('PendingQueue', () => {
  const items = [
    { id: '1', title: 'Request 1', status: 'pending', date: '2024-01-01' },
    { id: '2', title: 'Request 2', subtitle: 'Sub', status: 'pending', date: '2024-01-02' },
  ];

  it('renders loading state', () => {
    render(<PendingQueue title="Queue" items={[]} isLoading />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<PendingQueue title="Queue" items={[]} />);
    expect(screen.getByText('No pending items')).toBeInTheDocument();
  });

  it('renders custom empty message', () => {
    render(<PendingQueue title="Queue" items={[]} emptyMessage="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders items', () => {
    render(<PendingQueue title="Queue" items={items} />);
    expect(screen.getByText('Request 1')).toBeInTheDocument();
    expect(screen.getByText('Request 2')).toBeInTheDocument();
  });

  it('renders view all button when onViewAll provided', () => {
    const onViewAll = vi.fn();
    render(<PendingQueue title="Queue" items={items} onViewAll={onViewAll} />);
    expect(screen.getByText(/View All/)).toBeInTheDocument();
  });

  it('renders actions when provided', () => {
    render(<PendingQueue title="Queue" items={items} actions={() => <button>Review</button>} />);
    expect(screen.getAllByText('Review')).toHaveLength(2);
  });
});
