import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useAuthStore } from '../store/useAuthStore';
import { useHasAllPermissions, useHasAnyPermission, useHasPermission } from './useHasPermission';

describe('useHasPermission', () => {
  it('returns true when user has the permission', () => {
    useAuthStore.setState({ permissions: [{ code: 'users:read', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasPermission('users:read'));
    expect(result.current).toBe(true);
  });

  it('returns false when user lacks the permission', () => {
    useAuthStore.setState({ permissions: [{ code: 'users:read', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasPermission('users:delete'));
    expect(result.current).toBe(false);
  });

  it('returns true for super admin', () => {
    useAuthStore.setState({ permissions: [{ code: '*:*', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasPermission('anything:here'));
    expect(result.current).toBe(true);
  });
});

describe('useHasAnyPermission', () => {
  it('returns true if any matches', () => {
    useAuthStore.setState({ permissions: [{ code: 'users:read', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasAnyPermission(['users:read', 'users:delete']));
    expect(result.current).toBe(true);
  });

  it('returns false if none match', () => {
    useAuthStore.setState({ permissions: [{ code: 'users:read', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasAnyPermission(['users:delete', 'users:create']));
    expect(result.current).toBe(false);
  });
});

describe('useHasAllPermissions', () => {
  it('returns true if all match', () => {
    useAuthStore.setState({
      permissions: [
        { code: 'users:read', scope: 'global' as const },
        { code: 'users:create', scope: 'global' as const },
      ],
    });
    const { result } = renderHook(() => useHasAllPermissions(['users:read', 'users:create']));
    expect(result.current).toBe(true);
  });

  it('returns false if not all match', () => {
    useAuthStore.setState({ permissions: [{ code: 'users:read', scope: 'global' as const }] });
    const { result } = renderHook(() => useHasAllPermissions(['users:read', 'users:delete']));
    expect(result.current).toBe(false);
  });
});
