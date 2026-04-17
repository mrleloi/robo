import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  dashboardKeys,
  useClientCount,
  useHoldingsCount,
  usePendingFunding,
  usePendingPortfolioRequests,
  usePendingWithdrawals,
  useRecentAuditLogs,
  useRecentClients,
  useRecentPortfolioRequests,
  useUserCount,
} from './useDashboard';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getPendingPortfolioRequests: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getPendingWithdrawals: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getPendingFunding: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getUserCount: vi.fn().mockResolvedValue({ data: [], total: 5 }),
    getClientCount: vi.fn().mockResolvedValue({ data: [], total: 10 }),
    getHoldingsCount: vi.fn().mockResolvedValue({ data: [], total: 3 }),
    getRecentClients: vi.fn().mockResolvedValue({ data: [] }),
    getRecentPortfolioRequests: vi.fn().mockResolvedValue({ data: [] }),
    getRecentAuditLogs: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

vi.mock('../apis/dashboard', () => ({ dashboardApi: mockApi }));

// Mock permissions to enable queries
vi.mock('@/core/auth/hooks/usePermissions', () => ({
  usePermissions: () => ({
    permissions: [{ code: '*:*', scope: 'global' }],
    hasPermission: () => true,
    hasAnyPermission: () => true,
    hasAllPermissions: () => true,
    fetchPermissions: vi.fn(),
  }),
}));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('dashboardKeys', () => {
  it('generates keys', () => {
    expect(dashboardKeys.all).toEqual(['dashboard']);
    expect(dashboardKeys.pendingPortfolio()).toEqual(['dashboard', 'pending-portfolio']);
    expect(dashboardKeys.userCount()).toEqual(['dashboard', 'user-count']);
  });
});

describe('usePendingPortfolioRequests', () => {
  it('fetches pending', async () => {
    const { result } = renderHook(() => usePendingPortfolioRequests(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('usePendingWithdrawals', () => {
  it('fetches pending', async () => {
    const { result } = renderHook(() => usePendingWithdrawals(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('usePendingFunding', () => {
  it('fetches pending', async () => {
    const { result } = renderHook(() => usePendingFunding(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useUserCount', () => {
  it('fetches count', async () => {
    const { result } = renderHook(() => useUserCount(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(5);
  });
});

describe('useClientCount', () => {
  it('fetches count', async () => {
    const { result } = renderHook(() => useClientCount(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(10);
  });
});

describe('useHoldingsCount', () => {
  it('fetches count', async () => {
    const { result } = renderHook(() => useHoldingsCount(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(3);
  });
});

describe('useRecentClients', () => {
  it('fetches recent', async () => {
    const { result } = renderHook(() => useRecentClients(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useRecentPortfolioRequests', () => {
  it('fetches recent', async () => {
    const { result } = renderHook(() => useRecentPortfolioRequests(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useRecentAuditLogs', () => {
  it('fetches recent', async () => {
    const { result } = renderHook(() => useRecentAuditLogs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
