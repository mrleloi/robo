import { apiManager } from '../../../core/api/apiManager';
import type {
  CreatePortfolioTemplateDto,
  PaginatedPortfolioTemplateResponse,
  PortfolioTemplate,
  PortfolioTemplateListParams,
  UpdatePortfolioTemplateDto,
} from '../types/portfolio-template.types';

const BASE_URL = '/v1/portfolio-templates';

export const portfolioTemplatesApi = {
  getAll: (params?: PortfolioTemplateListParams) =>
    apiManager.get<PaginatedPortfolioTemplateResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<PortfolioTemplate>(`${BASE_URL}/${id}`),

  create: (data: CreatePortfolioTemplateDto) => apiManager.post<PortfolioTemplate>(BASE_URL, data),

  update: (id: string, data: UpdatePortfolioTemplateDto) =>
    apiManager.patch<PortfolioTemplate>(`${BASE_URL}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${BASE_URL}/${id}`),
};
