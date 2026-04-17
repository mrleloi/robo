import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import DashboardPage from './DashboardPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

vi.mock('../../../core/auth/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: { firstName: 'Admin' },
    isSystemAdmin: true,
    isBackOffice: false,
    isTR: false,
    isStaff: false,
  }),
}));

vi.mock('../components/SystemAdminDashboard', () => ({
  SystemAdminDashboard: () => <div data-testid="sysadmin-dashboard">SysAdmin Dashboard</div>,
}));

vi.mock('../components/BackOfficeDashboard', () => ({
  BackOfficeDashboard: () => <div>BackOffice</div>,
}));

vi.mock('../components/TradingRepDashboard', () => ({
  TradingRepDashboard: () => <div>TR</div>,
}));

vi.mock('../components/StaffDashboard', () => ({
  StaffDashboard: () => <div>Staff</div>,
}));

describe('DashboardPage', () => {
  it('renders dashboard title', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('renders greeting with user name', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Welcome back, Admin')).toBeInTheDocument();
  });

  it('renders system admin dashboard', () => {
    render(<DashboardPage />);
    expect(screen.getByTestId('sysadmin-dashboard')).toBeInTheDocument();
  });
});
