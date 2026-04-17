import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import UserListPage from './UserListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useUsers', () => ({
  useUsers: () => ({ data: [], isLoading: false }),
  useRoles: () => ({ data: [] }),
  useRoleMap: () => ({}),
  useExportUsers: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/UserFormModal', () => ({
  UserFormModal: () => null,
}));

vi.mock('../components/BulkImportUsersModal', () => ({
  BulkImportUsersModal: () => null,
}));

describe('UserListPage', () => {
  it('renders page title', () => {
    render(<UserListPage />);
    expect(screen.getByText('User Management')).toBeInTheDocument();
  });

  it('renders filter bar', () => {
    render(<UserListPage />);
    expect(screen.getByPlaceholderText('Search users...')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<UserListPage />);
    expect(screen.getByText('No users found')).toBeInTheDocument();
  });

  it('renders add user button', () => {
    render(<UserListPage />);
    expect(screen.getByText('Add User')).toBeInTheDocument();
  });
});
