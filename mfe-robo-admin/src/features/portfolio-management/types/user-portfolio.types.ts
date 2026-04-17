import type { PortfolioTemplateDetail } from './portfolio-template.types';

export interface UserPortfolio {
  id: string;
  name: string | null;
  description: string | null;
  riskLevel: string;
  status?: string;
  isPrimary?: boolean;
  companyId?: string;
  userName?: string;
  userId?: string;
  details?: PortfolioTemplateDetail[];
  createdAt: string;
  updatedAt: string | null;
}

export interface UserPortfolioListParams {
  page?: number;
  limit?: number;
  search?: string;
  riskLevel?: string;
  status?: string;
  userId?: string;
  companyId?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedUserPortfolioResponse {
  data: UserPortfolio[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UpdateUserPortfolioDto {
  name?: string;
  description?: string;
  riskLevel?: string;
}
