import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useAuthStore } from '../store/useAuthStore';
import { useCurrentUser } from './useCurrentUser';

describe('useCurrentUser', () => {
  it('returns null user when not authenticated', () => {
    useAuthStore.setState({ user: null });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.user).toBeNull();
  });

  it('identifies system admin', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 'admin',
        roleId: '1',
        firstName: 'A',
        lastName: 'B',
        companyId: null,
        contactId: null,
        createdAt: '',
        updatedAt: '',
        role: { id: '1', name: 'system-administrator', displayName: 'System Admin' },
      },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.isSystemAdmin).toBe(true);
    expect(result.current.isBackOffice).toBe(false);
    expect(result.current.isTR).toBe(false);
    expect(result.current.isStaff).toBe(false);
    expect(result.current.isClient).toBe(false);
  });

  it('identifies back office user', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 'bo',
        roleId: '2',
        firstName: null,
        lastName: null,
        companyId: null,
        contactId: null,
        createdAt: '',
        updatedAt: '',
        role: { id: '2', name: 'back-office-user', displayName: 'Back Office' },
      },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.isBackOffice).toBe(true);
  });

  it('identifies trading representative', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 'tr',
        roleId: '3',
        firstName: null,
        lastName: null,
        companyId: null,
        contactId: null,
        createdAt: '',
        updatedAt: '',
        role: { id: '3', name: 'trading-representative', displayName: 'TR' },
      },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.isTR).toBe(true);
  });

  it('identifies staff', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 's',
        roleId: '4',
        firstName: null,
        lastName: null,
        companyId: null,
        contactId: null,
        createdAt: '',
        updatedAt: '',
        role: { id: '4', name: 'staff', displayName: 'Staff' },
      },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.isStaff).toBe(true);
  });

  it('identifies client/user', () => {
    useAuthStore.setState({
      user: {
        id: '1',
        username: 'u',
        roleId: '5',
        firstName: null,
        lastName: null,
        companyId: null,
        contactId: null,
        createdAt: '',
        updatedAt: '',
        role: { id: '5', name: 'user', displayName: 'User' },
      },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current.isClient).toBe(true);
  });
});
