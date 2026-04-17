import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App';

// Mock all route components to avoid pulling in their heavy dependencies
vi.mock('@/routes/login', () => ({ default: () => <div data-testid="login-page">Login</div> }));
vi.mock('@/routes/open-trading-account', () => ({
  default: () => <div data-testid="open-trading-page">Open Trading</div>,
}));
vi.mock('@/routes/dashboard', () => ({
  default: () => <div data-testid="dashboard-page">Dashboard</div>,
}));
vi.mock('@/routes/goal', () => ({ default: () => <div>Goal</div> }));
vi.mock('@/routes/portfolio-strategy', () => ({ default: () => <div>Strategy</div> }));
vi.mock('@/routes/portfolio-strategy-detail', () => ({
  default: () => <div>Strategy Detail</div>,
}));
vi.mock('@/routes/create-profile', () => ({ default: () => <div>Create Profile</div> }));
vi.mock('@/routes/confirm-risk', () => ({ default: () => <div>Confirm Risk</div> }));
vi.mock('@/routes/result', () => ({ default: () => <div>Result</div> }));
vi.mock('@/routes/investment-plan', () => ({ default: () => <div>Investment Plan</div> }));
vi.mock('@/routes/browse-funds', () => ({ default: () => <div>Browse Funds</div> }));
vi.mock('@/routes/withdraw', () => ({ default: () => <div>Withdraw</div> }));
vi.mock('@/routes/change-password', () => ({ default: () => <div>Change Password</div> }));
vi.mock('@/routes/account-profile', () => ({ default: () => <div>Account Profile</div> }));

// Mock AppLayout to just render children (Outlet) without auth checks
vi.mock('@/layouts/AppLayout', async () => {
  const { Outlet } = await import('react-router');
  return { default: () => <Outlet /> };
});

// Mock auth store
const mockRestoreSession = vi.fn();
vi.mock('@/store/useAuthStore', () => ({
  useAuthStore: vi.fn((selector) => {
    const state = { restoreSession: mockRestoreSession };
    return selector(state);
  }),
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render login page on /login route', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });

  it('should render open-trading-account page', () => {
    render(
      <MemoryRouter initialEntries={['/open-trading-account']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('open-trading-page')).toBeInTheDocument();
  });

  it('should render dashboard on root route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
  });

  it('should call restoreSession on mount', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(mockRestoreSession).toHaveBeenCalled();
  });
});
