import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import type {
  GetPortfolioRequestsParams,
  PaginatedPortfolioRequestsResponse,
  PortfolioRequest,
} from '@/types/portfolioRequest';

export const getMyPortfolioRequests = async (
  params: GetPortfolioRequestsParams = {},
): Promise<PaginatedPortfolioRequestsResponse> =>
  withApiLog('Get my portfolio requests', () => {
    const {
      accountId,
      requestType,
      status,
      initiatedBy,
      fromDate,
      toDate,
      page = 1,
      limit = 20,
      sortBy = 'requestDate',
      sortOrder = 'DESC',
    } = params;

    return apiManager.get<PaginatedPortfolioRequestsResponse>(
      '/v1/portfolio-requests/my-requests',
      {
        params: {
          accountId,
          requestType,
          status,
          initiatedBy,
          fromDate,
          toDate,
          page,
          limit,
          sortBy,
          sortOrder,
        },
      },
    );
  });

export const getPortfolioRequestById = async (id: string): Promise<PortfolioRequest> =>
  withApiLog('Get portfolio request by ID', () =>
    apiManager.get<PortfolioRequest>(`/v1/portfolio-requests/${id}`),
  );

export const confirmPortfolioRequest = async (id: string): Promise<PortfolioRequest> =>
  withApiLog('Confirm portfolio request', () =>
    apiManager.post<PortfolioRequest>(`/v1/portfolio-requests/${id}/confirm`),
  );

export const cancelPortfolioRequest = async (
  id: string,
  reason?: string,
): Promise<PortfolioRequest> =>
  withApiLog('Cancel portfolio request', () =>
    apiManager.post<PortfolioRequest>(`/v1/portfolio-requests/${id}/cancel`, { reason }),
  );

export const getPendingConfirmations = async (): Promise<PaginatedPortfolioRequestsResponse> =>
  withApiLog('Get pending confirmations', () =>
    apiManager.get<PaginatedPortfolioRequestsResponse>(
      '/v1/portfolio-requests/pending-confirmations',
    ),
  );

export const declinePortfolioRequest = async (
  id: string,
  reason?: string,
): Promise<PortfolioRequest> =>
  withApiLog('Decline portfolio request', () =>
    apiManager.post<PortfolioRequest>(`/v1/portfolio-requests/${id}/decline`, { reason }),
  );
