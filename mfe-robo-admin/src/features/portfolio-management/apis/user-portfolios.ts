import type { AxiosResponse } from 'axios';

import { apiManager } from '../../../core/api/apiManager';
import type {
  PaginatedUserPortfolioResponse,
  UpdateUserPortfolioDto,
  UserPortfolio,
  UserPortfolioListParams,
} from '../types/user-portfolio.types';

const BASE_URL = '/v1/portfolios';
const REQUESTS_URL = '/v1/portfolio-requests';

export interface CreatePortfolioChangeRequestDto {
  targetUserId: string;
  portfolioId: string;
  suggestedRiskLevel: string;
  reason: string;
}

export const userPortfoliosApi = {
  getAll: (params?: UserPortfolioListParams) =>
    apiManager.get<PaginatedUserPortfolioResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<UserPortfolio>(`${BASE_URL}/${id}`),

  update: (id: string, data: UpdateUserPortfolioDto) =>
    apiManager.patch<UserPortfolio>(`${BASE_URL}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${BASE_URL}/${id}`),

  activateBulk: (ids: string[]) =>
    Promise.all(
      ids.map((id) => apiManager.patch<UserPortfolio>(`${BASE_URL}/${id}`, { status: 'active' })),
    ),

  createChangeRequest: (data: CreatePortfolioChangeRequestDto) =>
    apiManager.post(REQUESTS_URL, data),

  exportAll: (): Promise<AxiosResponse<Blob>> =>
    apiManager.getInstance().get<Blob>(`${BASE_URL}/export`, { responseType: 'blob' }),

  exportAllocations: (): Promise<AxiosResponse<Blob>> =>
    apiManager.getInstance().get<Blob>(`${BASE_URL}/export-allocations`, { responseType: 'blob' }),
};
