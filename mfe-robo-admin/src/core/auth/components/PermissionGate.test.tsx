import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useAuthStore } from '../store/useAuthStore';
import { PermissionGate } from './PermissionGate';

describe('PermissionGate', () => {
  it('renders children when user has permission', () => {
    useAuthStore.setState({
      permissions: [{ code: 'users:read', scope: 'global' as const }],
    });

    render(
      <PermissionGate permission="users:read">
        <div>Protected Content</div>
      </PermissionGate>,
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders fallback when user lacks permission', () => {
    useAuthStore.setState({ permissions: [] });

    render(
      <PermissionGate permission="users:read" fallback={<div>No Access</div>}>
        <div>Protected Content</div>
      </PermissionGate>,
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('No Access')).toBeInTheDocument();
  });

  it('renders nothing when user lacks permission and no fallback', () => {
    useAuthStore.setState({ permissions: [] });

    const { container } = render(
      <PermissionGate permission="users:read">
        <div>Protected Content</div>
      </PermissionGate>,
    );

    expect(container.innerHTML).toBe('');
  });
});
