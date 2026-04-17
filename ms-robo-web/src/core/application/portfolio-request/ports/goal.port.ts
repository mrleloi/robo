import { GoalEntity } from '@persistence/entities/portfolio/goal.entity';
import {
  InvestmentPurpose,
  GoalWithdrawalMethod,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';

/**
 * Data for creating a new goal
 */
export interface CreateGoalData {
  portfolioId: string;
  name: string;
  investmentPurpose: InvestmentPurpose;
  targetAmount: Decimal;
  targetYear: number;
  topUpAmount?: Decimal;
  annualContribution?: Decimal;
  contributionUntilYear?: number;
  withdrawalMethod: GoalWithdrawalMethod;
  withdrawalPeriodYears?: number;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for updating a goal
 */
export interface UpdateGoalData {
  name?: string;
  investmentPurpose?: InvestmentPurpose;
  targetAmount?: Decimal;
  targetYear?: number;
  currentValue?: Decimal;
  topUpAmount?: Decimal;
  annualContribution?: Decimal;
  contributionUntilYear?: number | null;
  withdrawalMethod?: GoalWithdrawalMethod;
  withdrawalPeriodYears?: number | null;
  updatedBy?: string;
  updatedIp?: string;
}

/**
 * Port for accessing goal data
 */
export interface GoalPort {
  /**
   * Find a goal by ID
   */
  findById(id: string): Promise<GoalEntity | null>;

  /**
   * Find a goal by portfolio ID
   */
  findByPortfolioId(portfolioId: string): Promise<GoalEntity | null>;

  /**
   * Create a new goal
   */
  create(data: CreateGoalData): Promise<GoalEntity>;

  /**
   * Update a goal
   */
  update(id: string, data: UpdateGoalData): Promise<GoalEntity>;

  /**
   * Soft delete a goal
   */
  softDelete(id: string): Promise<void>;
}
