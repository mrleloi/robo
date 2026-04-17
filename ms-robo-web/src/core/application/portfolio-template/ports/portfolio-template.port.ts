import type { Decimal } from 'decimal.js';
import type { RiskLevel } from '@persistence/entities/enums';

// =============================================================================
// Input Types
// =============================================================================

export interface TemplateDetailInput {
  lineId: number;
  name?: string;
  instrumentId?: string;
  assetClass?: string;
  market?: string;
  weightage: number; // 0-100, will be converted to decimal (0-1)
}

export interface CreateTemplateData {
  name: string;
  description?: string;
  companyId: string;
  riskLevel: RiskLevel;
  details: TemplateDetailInput[];
}

export interface UpdateTemplateData {
  name?: string;
  description?: string;
  riskLevel?: RiskLevel;
  details?: TemplateDetailInput[];
}

export interface TemplatePaginationOptions {
  page: number;
  limit: number;
  companyId?: string;
  riskLevel?: RiskLevel;
  search?: string;
  orderBy?: 'name' | 'riskLevel' | 'createdAt';
  order?: 'ASC' | 'DESC';
}

// =============================================================================
// Output Types
// =============================================================================

export interface TemplateDetailResult {
  id: string;
  lineId: number;
  name: string | null;
  instrumentId: string | null;
  assetClass: string | null;
  market: string | null;
  weightage: Decimal | null;
  instrument?: {
    id: string;
    shortName: string;
    name: string;
    ticker: string | null;
    isin: string | null;
  };
}

export interface PortfolioTemplateResult {
  id: string;
  name: string | null;
  description: string | null;
  companyId: string;
  riskLevel: RiskLevel;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface PortfolioTemplateWithDetails extends PortfolioTemplateResult {
  details: TemplateDetailResult[];
}

export interface PaginatedTemplateResult {
  data: PortfolioTemplateResult[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// =============================================================================
// Port Interface
// =============================================================================

export interface PortfolioTemplatePort {
  /**
   * Find all portfolio templates with pagination
   */
  findTemplates(
    options: TemplatePaginationOptions,
  ): Promise<PaginatedTemplateResult>;

  /**
   * Find a single template by ID with full details
   */
  findTemplateById(id: string): Promise<PortfolioTemplateWithDetails | null>;

  /**
   * Create a new portfolio template with details
   */
  createTemplate(
    data: CreateTemplateData,
  ): Promise<PortfolioTemplateWithDetails>;

  /**
   * Update an existing template (replace details if provided)
   */
  updateTemplate(
    id: string,
    data: UpdateTemplateData,
  ): Promise<PortfolioTemplateWithDetails>;

  /**
   * Soft delete a template
   */
  softDeleteTemplate(id: string): Promise<void>;

  /**
   * Check if a template exists
   */
  templateExists(id: string): Promise<boolean>;

  /**
   * Copy a template with new name
   */
  copyTemplate(
    sourceId: string,
    name: string,
    description?: string,
  ): Promise<PortfolioTemplateWithDetails>;
}
