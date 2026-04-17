import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import { Decimal } from 'decimal.js';

/**
 * Data for creating a new portfolio detail
 */
export interface CreatePortfolioDetailData {
  portfolioId: string;
  lineId: number;
  name?: string;
  instrumentId?: string;
  assetClass?: string;
  market?: string;
  weightage?: Decimal;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for bulk creating portfolio details (copying from model)
 */
export interface BulkCreatePortfolioDetailData {
  portfolioId: string;
  details: Array<{
    lineId: number;
    name?: string;
    instrumentId?: string;
    assetClass?: string;
    market?: string;
    weightage?: Decimal;
  }>;
  createdBy: string;
  createdIp?: string;
}

/**
 * Port for accessing portfolio detail data
 */
export interface PortfolioDetailPort {
  /**
   * Find all details for a portfolio
   */
  findByPortfolioId(portfolioId: string): Promise<PortfolioDetailEntity[]>;

  /**
   * Create a new portfolio detail
   */
  create(data: CreatePortfolioDetailData): Promise<PortfolioDetailEntity>;

  /**
   * Bulk create portfolio details (for copying from model portfolio)
   */
  bulkCreate(
    data: BulkCreatePortfolioDetailData,
  ): Promise<PortfolioDetailEntity[]>;

  /**
   * Delete all details for a portfolio
   */
  deleteByPortfolioId(portfolioId: string): Promise<void>;
}
