import type { PortfolioTemplateResult } from '../../ports';

export interface GetTemplatesResult {
  data: PortfolioTemplateResult[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
