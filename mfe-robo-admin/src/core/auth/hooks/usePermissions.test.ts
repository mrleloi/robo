import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useAuthStore } from '../store/useAuthStore';
import { usePermissions } from './usePermissions';

describe('usePermissions', () => {
  it('returns permissions and helper functions', () => {
    useAuthStore.setState({
      permissions: [
        { code: 'users:read', scope: 'global' as const },
        { code: 'users:manage', scope: 'global' as const },
      ],
    });

    const { result } = renderHook(() => usePermissions());

    expect(result.current.permissions).toHaveLength(2);
    expect(result.current.hasPermission('users:read')).toBe(true);
    expect(result.current.hasPermission('clients:read')).toBe(false);
    expect(result.current.hasAnyPermission(['users:read', 'clients:read'])).toBe(true);
    expect(result.current.hasAllPermissions(['users:read', 'users:delete'])).toBe(true); // manage covers delete
    expect(result.current.fetchPermissions).toBeDefined();
  });
});
