export interface PortfolioTemplateDetail {
  id: string;
  lineId: number;
  name?: string | null;
  instrumentId?: string | null;
  assetClass?: string | null;
  market?: string | null;
  weightage: number;
  instrument?: {
    id: string;
    shortName: string;
    name: string;
    ticker: string | null;
    isin: string | null;
  };
}

export interface PortfolioTemplate {
  id: string;
  name: string | null;
  description: string | null;
  companyId: string;
  riskLevel: string;
  createdAt: string;
  updatedAt: string | null;
  details?: PortfolioTemplateDetail[];
}

export interface PortfolioTemplateListParams {
  page?: number;
  limit?: number;
  search?: string;
  riskLevel?: string;
  companyId?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedPortfolioTemplateResponse {
  data: PortfolioTemplate[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreatePortfolioTemplateDto {
  name: string;
  description?: string;
  companyId?: string;
  riskLevel: string;
  details: Omit<PortfolioTemplateDetail, 'id' | 'instrument'>[];
}

export interface UpdatePortfolioTemplateDto {
  name?: string;
  description?: string;
  riskLevel?: string;
  details?: Omit<PortfolioTemplateDetail, 'id' | 'instrument'>[];
}
