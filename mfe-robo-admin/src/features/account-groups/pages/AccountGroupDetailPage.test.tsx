import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import AccountGroupDetailPage from './AccountGroupDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ id: '1' }),
}));

vi.mock('../hooks/useAccountGroups', () => ({
  useAccountGroup: () => ({
    data: { id: '1', name: 'Group A', description: 'Test group', createdAt: '2024-01-01' },
    isLoading: false,
  }),
  useAccountGroupMembers: () => ({
    data: { data: [], total: 0 },
    isLoading: false,
  }),
}));

describe('AccountGroupDetailPage', () => {
  it('renders group details', () => {
    render(<AccountGroupDetailPage />);
    expect(screen.getAllByText('Group A').length).toBeGreaterThan(0);
  });
});
