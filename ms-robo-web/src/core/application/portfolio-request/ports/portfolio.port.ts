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
  instrumentName: string | null;
  assetClass: string | null;
  market: string | null;
  weightage: Decimal | null;
}

/**
 * Portfolio with request status information
 */
export interface PortfolioWithRequestStatus {
  portfolio: PortfolioEntity;
  requestId?: string;
  requestStatus?: string;
  submission?: SubmissionData;
  details?: PortfolioDetailData[];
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
   * Find portfolios by user ID (via QuestionSubmission)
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
   * Find the user's primary portfolio
   */
  findPrimaryByUserId(userId: string): Promise<PortfolioEntity | null>;

  /**
   * Count portfolios by user ID (via QuestionSubmission)
   */
  countByUserId(userId: string): Promise<number>;
}
