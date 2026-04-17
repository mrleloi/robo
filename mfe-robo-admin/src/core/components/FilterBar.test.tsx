import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FilterBar } from './FilterBar';

describe('FilterBar', () => {
  it('renders search filter', () => {
    render(
      <FilterBar
        filters={[{ key: 'search', label: 'Search', type: 'search', placeholder: 'Search...' }]}
        values={{ search: '' }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('renders select filter', () => {
    render(
      <FilterBar
        filters={[
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ],
          },
        ]}
        values={{ status: '' }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('renders reset button when onReset provided', () => {
    render(
      <FilterBar
        filters={[{ key: 'search', label: 'Search', type: 'search' }]}
        values={{ search: 'test' }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(screen.getByText('Reset')).toBeInTheDocument();
  });

  it('renders actions when provided', () => {
    render(
      <FilterBar
        filters={[]}
        values={{}}
        onChange={vi.fn()}
        actions={<button>Create New</button>}
      />,
    );
    expect(screen.getByText('Create New')).toBeInTheDocument();
  });

  it('handles unknown filter type gracefully', () => {
    const { container } = render(
      <FilterBar
        filters={[{ key: 'unknown', label: 'Unknown', type: 'custom' as never }]}
        values={{}}
        onChange={vi.fn()}
      />,
    );
    expect(container).toBeTruthy();
  });
});
