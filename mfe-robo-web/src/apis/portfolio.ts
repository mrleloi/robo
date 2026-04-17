import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import type { SubmissionResponse } from '@/types/riskProfile';

export interface PortfolioDetail {
  id: string;
  lineId: number;
  name: string | null;
  instrumentId: string | null;
  instrumentName: string | null;
  assetClass: string | null;
  market: string | null;
  weightage: number | null;
}

export type PortfolioStatus = 'draft' | 'active' | 'rebalancing' | 'closed';

export interface Portfolio {
  id: string;
  name: string | null;
  description: string | null;
  riskLevel: 'high' | 'medium' | 'low';
  userId?: string | null;
  status: PortfolioStatus;
  isPrimary: boolean;
  requestId?: string;
  requestStatus?: string;
  submission?: SubmissionResponse;
  details?: PortfolioDetail[];
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

export interface PaginatedPortfoliosResponse {
  data: Portfolio[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetMyPortfoliosParams {
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'name' | 'riskLevel';
  sortOrder?: 'ASC' | 'DESC';
}

export const getMyPortfolios = async (
  params: GetMyPortfoliosParams = {},
): Promise<PaginatedPortfoliosResponse> =>
  withApiLog('Get my portfolios', () => {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'DESC' } = params;
    return apiManager.get<PaginatedPortfoliosResponse>('/v1/portfolios/my-portfolios', {
      params: { page, limit, sortBy, sortOrder },
    });
  });

export const getPortfolioById = async (portfolioId: string): Promise<Portfolio> =>
  withApiLog('Get portfolio by ID', () =>
    apiManager.get<Portfolio>(`/v1/portfolios/${portfolioId}`),
  );

export const updatePortfolio = async (
  portfolioId: string,
  data: { name?: string; description?: string },
): Promise<Portfolio> =>
  withApiLog('Update portfolio', () =>
    apiManager.patch<Portfolio>(`/v1/portfolios/${portfolioId}`, data),
  );

export const deletePortfolio = async (portfolioId: string): Promise<void> =>
  withApiLog('Delete portfolio', () => apiManager.delete(`/v1/portfolios/${portfolioId}`));

export type UpdateStrategyResponse = Portfolio;

export const updateMyStrategy = async (
  riskLevel: 'high' | 'medium' | 'low',
): Promise<UpdateStrategyResponse> =>
  withApiLog('Update portfolio strategy', () =>
    apiManager.patch<UpdateStrategyResponse>('/v1/portfolios/my-strategy', { riskLevel }),
  );
