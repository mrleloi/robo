import type { RiskLevel } from '@persistence/entities/enums';

export interface GetTemplatesFilterOptions {
  companyId?: string;
  riskLevel?: RiskLevel;
  search?: string;
}

export interface GetTemplatesSortOptions {
  orderBy: 'name' | 'riskLevel' | 'createdAt';
  order: 'ASC' | 'DESC';
}

export class GetTemplatesQuery {
  constructor(
    public readonly page: number,
    public readonly limit: number,
    public readonly filterOptions?: GetTemplatesFilterOptions | null,
    public readonly sortOptions?: GetTemplatesSortOptions | null,
  ) {}
}
