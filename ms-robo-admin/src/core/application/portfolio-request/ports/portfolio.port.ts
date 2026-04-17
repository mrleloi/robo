import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';
import type { QuestionSubmissionEntity } from '@persistence/entities/questionnaire';
import type { Decimal } from 'decimal.js';

/**
 * Portfolio with its linked submission
 */
export interface PortfolioWithSubmission {
  portfolio: PortfolioEntity;
  submission: QuestionSubmissionEntity | null;
}

/**
 * Data for creating a new portfolio
 */
export interface CreatePortfolioData {
  companyId: string;
  riskLevel: RiskLevel;
  name?: string;
  description?: string;
  agentId?: string;
  userId?: string;
  status?: PortfolioStatus;
  isPrimary?: boolean;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for updating a portfolio
 */
export interface UpdatePortfolioData {
  name?: string;
  description?: string;
  riskLevel?: RiskLevel;
  status?: PortfolioStatus;
  isPrimary?: boolean;
  updatedBy?: string;
  updatedIp?: string;
}

/**
 * Submission answer with question details
 */
export interface SubmissionAnswerData {
  questionId: string;
  questionName?: string;
  questionDetail?: string;
  answer: string;
}

/**
 * Submission data for portfolio response
 */
export interface SubmissionData {
  id: string;
  questionGoal: string;
  answerDate: Date;
  answers?: SubmissionAnswerData[];
}

/**
 * Portfolio detail data (asset allocation)
 */
export interface PortfolioDetailData {
  id: string;
  lineId: number;
  name: string | null;
  instrumentId: string | null;
  assetClass: string | null;
  market: string | null;
  weightage: Decimal | null;
}

/**
 * Portfolio with user name for admin list views
 */
export interface PortfolioWithRequestStatus {
  portfolio: PortfolioEntity;
  userName?: string;
}

/**
 * Pagination options
 */
export interface PortfolioPaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

/**
 * Admin pagination options with filters
 */
export interface AdminPortfolioPaginationOptions
  extends PortfolioPaginationOptions {
  search?: string;
  riskLevel?: string;
  companyId?: string;
  status?: string;
  userId?: string;
}

/**
 * Paginated result
 */
export interface PaginatedPortfolioResult {
  data: PortfolioWithRequestStatus[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Flat row shape returned from the repository for portfolio-level export (Button 1).
 * Monetary values are pre-aggregated in base currency.
 */
export interface PortfolioExportRow {
  portfolioId: string;
  portfolioAssigned: string;
  clientId: string;
  portfolioValuation: number;
  cashValuation: number;
  riskLevel: string;
  status: string;
  isPrimary: boolean;
  createdAt: Date | string;
}

/**
 * Flat row shape returned from the repository for the holdings & target
 * allocations export (Button 2). One row per (portfolio, instrument) pair;
 * cash positions appear as rows with `rowType = 'cash'`.
 */
export interface PortfolioAllocationExportRow {
  portfolioId: string;
  clientId: string;
  productId: string;
  instrumentName: string;
  qty: number | null;
  price: number | null;
  holdingValue: number;
  targetPct: number | null;
  rowType: 'holding' | 'cash' | 'target_only';
}

/**
 * Port for accessing portfolio data
 */
export interface PortfolioPort {
  /**
   * Find a portfolio by ID
   */
  findById(id: string): Promise<PortfolioEntity | null>;

  /**
   * Find a portfolio by ID with its linked submission
   */
  findByIdWithSubmission(id: string): Promise<PortfolioWithSubmission | null>;

  /**
   * Find portfolios by risk level
   */
  findByRiskLevel(riskLevel: RiskLevel): Promise<PortfolioEntity[]>;

  /**
   * Find portfolios for a company
   */
  findByCompany(companyId: string): Promise<PortfolioEntity[]>;

  /**
   * Find the appropriate portfolio for a risk level within a company
   */
  findByCompanyAndRiskLevel(
    companyId: string,
    riskLevel: RiskLevel,
  ): Promise<PortfolioEntity | null>;

  /**
   * Find the MODEL portfolio for a company and risk level.
   * Model portfolios are those without agentId and without linked submission.
   * Used for copying portfolio details to user portfolios.
   */
  findModelPortfolioByCompanyAndRiskLevel(
    companyId: string,
    riskLevel: RiskLevel,
  ): Promise<PortfolioEntity | null>;

  /**
   * Create a new portfolio
   */
  create(data: CreatePortfolioData): Promise<PortfolioEntity>;

  /**
   * Find portfolios by user ID
   */
  findByUserId(
    userId: string,
    options: PortfolioPaginationOptions,
  ): Promise<PaginatedPortfolioResult>;

  /**
   * Find portfolio by ID with request status
   */
  findByIdWithRequestStatus(
    id: string,
  ): Promise<PortfolioWithRequestStatus | null>;

  /**
   * Check if user owns the portfolio
   */
  isOwner(portfolioId: string, userId: string): Promise<boolean>;

  /**
   * Update a portfolio
   */
  update(id: string, data: UpdatePortfolioData): Promise<PortfolioEntity>;

  /**
   * Soft delete a portfolio
   */
  softDelete(id: string): Promise<void>;

  /**
   * Count portfolios by user ID
   */
  countByUserId(userId: string): Promise<number>;

  /**
   * Find all user portfolios (admin view) with pagination and filters
   */
  findAllPaginated(
    options: AdminPortfolioPaginationOptions,
  ): Promise<PaginatedPortfolioResult>;

  /**
   * Find all portfolios for export (no pagination, no filters).
   * Returns portfolio-level rows with aggregated valuations for Button 1.
   */
  findAllForExport(): Promise<PortfolioExportRow[]>;

  /**
   * Find holdings, cash positions, and target allocations for the allocations
   * export (Button 2). Scope: primary portfolios only. Joint-account
   * positions are deduplicated to the primary holder.
   */
  findAllForAllocationExport(): Promise<PortfolioAllocationExportRow[]>;
}
