import { apiManager } from '../../../core/api/apiManager';
import type { PaginatedClientResponse } from '../../client-management/types/client.types';
import type { FundingRequestListResponse } from '../../funding-requests/types/funding-request.types';
import type { PaginatedHoldingsResponse } from '../../holdings/types/holdings.types';
import type { PaginatedPortfolioRequestResponse } from '../../portfolio-requests/types/portfolio-request.types';
import type { PaginatedAuditLogs } from '../../system-settings/types/settings.types';
import type { WithdrawRequestListResponse } from '../../withdrawal-requests/types/withdrawal-request.types';

export const dashboardApi = {
  // Pending approvals
  getPendingPortfolioRequests: (params?: { page?: number; limit?: number }) =>
    apiManager.get<PaginatedPortfolioRequestResponse>('/v1/portfolio-requests/pending-approvals', {
      params: { page: 1, limit: 5, ...params },
    }),

  getPendingWithdrawals: (params?: { page?: number; limit?: number }) =>
    apiManager.get<WithdrawRequestListResponse>('/v1/withdraw-requests/pending-approvals', {
      params: { page: 1, limit: 5, ...params },
    }),

  getPendingFunding: (params?: { page?: number; limit?: number }) =>
    apiManager.get<FundingRequestListResponse>('/v1/funding-requests/pending-approvals', {
      params: { page: 1, limit: 5, ...params },
    }),

  // Counts (fetch with limit=1 to get just the total)
  getUserCount: () =>
    apiManager.get<{ data: unknown[]; total: number }>('/v1/users', {
      params: { page: 1, limit: 1 },
    }),

  getClientCount: () =>
    apiManager.get<PaginatedClientResponse>('/v1/clients', {
      params: { page: 1, limit: 1 },
    }),

  getHoldingsCount: () =>
    apiManager.get<PaginatedHoldingsResponse>('/v1/admin/holdings', {
      params: { page: 1, limit: 1 },
    }),

  // Recent items
  getRecentClients: (limit = 5) =>
    apiManager.get<PaginatedClientResponse>('/v1/clients', {
      params: { page: 1, limit, sortOrder: 'DESC' },
    }),

  getRecentPortfolioRequests: (limit = 5) =>
    apiManager.get<PaginatedPortfolioRequestResponse>('/v1/portfolio-requests', {
      params: { page: 1, limit, sortOrder: 'DESC' },
    }),

  // Audit logs
  getRecentAuditLogs: (limit = 10) =>
    apiManager.get<PaginatedAuditLogs>('/v1/audit-logs', {
      params: { page: 1, limit, sortOrder: 'DESC' },
    }),
};
