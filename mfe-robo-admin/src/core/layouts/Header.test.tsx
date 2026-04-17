import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Header from './Header';

vi.mock('react-router', () => ({
  useLocation: () => ({ pathname: '/dashboard' }),
}));

vi.mock('../auth/store/useAuthStore', () => ({
  useAuthStore: () => ({
    user: { firstName: 'John', lastName: 'Doe', username: 'johndoe' },
  }),
}));

vi.mock('./useSidebarStore', () => ({
  useSidebarStore: () => ({
    toggleSidebar: vi.fn(),
    isDesktopOpen: true,
    toggleDesktopSidebar: vi.fn(),
  }),
}));

describe('Header', () => {
  it('renders user display name', () => {
    render(<Header />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('renders breadcrumb from pathname', () => {
    render(<Header />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('renders toggle menu button', () => {
    render(<Header />);
    expect(screen.getByLabelText('Toggle menu')).toBeInTheDocument();
  });
});
