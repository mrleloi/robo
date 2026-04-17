import { describe, expect, it, vi } from 'vitest';

import { dashboardApi } from './dashboard';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('dashboardApi', () => {
  it('getPendingPortfolioRequests', () => {
    dashboardApi.getPendingPortfolioRequests();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/pending-approvals', {
      params: { page: 1, limit: 5 },
    });
  });

  it('getPendingWithdrawals', () => {
    dashboardApi.getPendingWithdrawals();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests/pending-approvals', {
      params: { page: 1, limit: 5 },
    });
  });

  it('getPendingFunding', () => {
    dashboardApi.getPendingFunding();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/funding-requests/pending-approvals', {
      params: { page: 1, limit: 5 },
    });
  });

  it('getUserCount', () => {
    dashboardApi.getUserCount();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users', {
      params: { page: 1, limit: 1 },
    });
  });

  it('getClientCount', () => {
    dashboardApi.getClientCount();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/clients', {
      params: { page: 1, limit: 1 },
    });
  });

  it('getHoldingsCount', () => {
    dashboardApi.getHoldingsCount();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/admin/holdings', {
      params: { page: 1, limit: 1 },
    });
  });

  it('getRecentClients', () => {
    dashboardApi.getRecentClients(3);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/clients', {
      params: { page: 1, limit: 3, sortOrder: 'DESC' },
    });
  });

  it('getRecentPortfolioRequests', () => {
    dashboardApi.getRecentPortfolioRequests();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests', {
      params: { page: 1, limit: 5, sortOrder: 'DESC' },
    });
  });

  it('getRecentAuditLogs', () => {
    dashboardApi.getRecentAuditLogs();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/audit-logs', {
      params: { page: 1, limit: 10, sortOrder: 'DESC' },
    });
  });
});
