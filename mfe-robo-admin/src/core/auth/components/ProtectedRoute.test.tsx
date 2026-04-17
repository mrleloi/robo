import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../store/useAuthStore';
import { ProtectedRoute } from './ProtectedRoute';

const { mockNavigate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
}));

vi.mock('react-router', () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
  Outlet: () => <div data-testid="outlet">Outlet Content</div>,
  useLocation: () => ({ pathname: '/test' }),
  useNavigate: () => mockNavigate,
}));

describe('ProtectedRoute', () => {
  it('shows loading spinner when isLoading', () => {
    useAuthStore.setState({ isAuthenticated: false, isLoading: true });
    const { container } = render(<ProtectedRoute />);
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('redirects to login when not authenticated', () => {
    useAuthStore.setState({ isAuthenticated: false, isLoading: false, permissions: [] });
    render(<ProtectedRoute />);
    expect(screen.getByTestId('navigate')).toHaveTextContent('/login');
  });

  it('renders outlet when authenticated with no permission required', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      permissions: [],
    });
    render(<ProtectedRoute />);
    expect(screen.getByTestId('outlet')).toBeInTheDocument();
  });

  it('redirects to unauthorized when lacking permission', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      permissions: [],
    });
    render(<ProtectedRoute permission="admin:manage" />);
    expect(screen.getByTestId('navigate')).toHaveTextContent('/unauthorized');
  });

  it('renders outlet when authenticated with correct permission', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      permissions: [{ code: 'admin:manage', scope: 'global' as const }],
    });
    render(<ProtectedRoute permission="admin:manage" />);
    expect(screen.getByTestId('outlet')).toBeInTheDocument();
  });
});
