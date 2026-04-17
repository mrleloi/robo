import { apiManager } from '../../../core/api/apiManager';
import type {
  ApprovePortfolioRequestData,
  PaginatedPortfolioRequestResponse,
  PortfolioRequest,
  PortfolioRequestListParams,
  RejectPortfolioRequestData,
} from '../types/portfolio-request.types';

const BASE_URL = '/v1/portfolio-requests';

export const portfolioRequestsApi = {
  getAll: (params?: PortfolioRequestListParams) =>
    apiManager.get<PaginatedPortfolioRequestResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<PortfolioRequest>(`${BASE_URL}/${id}`),

  approve: (id: string, data?: ApprovePortfolioRequestData) =>
    apiManager.post<PortfolioRequest>(`${BASE_URL}/${id}/approve`, data),

  reject: (id: string, data: RejectPortfolioRequestData) =>
    apiManager.post<PortfolioRequest>(`${BASE_URL}/${id}/reject`, data),

  confirm: (id: string) => apiManager.post<PortfolioRequest>(`${BASE_URL}/${id}/confirm`),

  cancel: (id: string) => apiManager.post<PortfolioRequest>(`${BASE_URL}/${id}/cancel`),
};
