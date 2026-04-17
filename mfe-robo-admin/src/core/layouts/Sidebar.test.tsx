import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Sidebar from './Sidebar';

vi.mock('react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: '/dashboard' }),
  useNavigate: () => vi.fn(),
}));

vi.mock('../auth/hooks/usePermissions', () => ({
  usePermissions: () => ({
    hasPermission: () => true,
  }),
}));

vi.mock('../auth/store/useAuthStore', () => ({
  useAuthStore: () => ({
    logout: vi.fn(),
  }),
}));

vi.mock('./useSidebarStore', () => ({
  useSidebarStore: () => ({
    isSidebarOpen: true,
    closeSidebar: vi.fn(),
  }),
}));

describe('Sidebar', () => {
  it('renders logo', () => {
    render(<Sidebar />);
    expect(screen.getByAltText('UTRADE Robo Admin')).toBeInTheDocument();
  });

  it('renders admin badge', () => {
    render(<Sidebar />);
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('renders logout button', () => {
    render(<Sidebar />);
    expect(screen.getByText('Logout')).toBeInTheDocument();
  });

  it('renders menu items', () => {
    render(<Sidebar />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('renders close menu button', () => {
    render(<Sidebar />);
    expect(screen.getByLabelText('Close menu')).toBeInTheDocument();
  });

  it('renders toggle sidebar button', () => {
    render(<Sidebar />);
    expect(screen.getByLabelText('Toggle sidebar')).toBeInTheDocument();
  });
});
