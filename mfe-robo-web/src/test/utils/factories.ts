import type {
  PaginatedPortfoliosResponse,
  Portfolio,
  UpdateStrategyResponse,
} from '@/apis/portfolio';

import type { ClientAccount, ClientAccountsResponse } from '@/types/account';
import type { User } from '@/types/auth';
import type {
  CreateFundingRequestResponse,
  FundingRequest,
  PaginatedFundingRequestsResponse,
} from '@/types/fundingRequest';
import type {
  AccountHoldingsResponse,
  AccountSummaryResponse,
  HoldingItem,
  ValuationHistoryResponse,
  ValuationPoint,
} from '@/types/holdings';
import type { Question, SubmissionResponse } from '@/types/riskProfile';
import type {
  CreateWithdrawRequestResponse,
  PaginatedWithdrawRequestsResponse,
  WithdrawRequest,
} from '@/types/withdrawRequest';

export function createUser(overrides?: Partial<User>): User {
  return {
    id: '1',
    username: 'testuser',
    roleId: 'ROLE-00000001',
    role: 'user',
    firstName: 'Test',
    lastName: 'User',
    companyId: 'company-1',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

export function createClientAccount(overrides?: Partial<ClientAccount>): ClientAccount {
  return {
    id: 'account-1',
    name: 'Main Account',
    status: 'ACTIVE',
    portfolio: {
      id: 'portfolio-1',
      name: 'Growth Portfolio',
      riskLevel: 'MODERATE',
    },
    ...overrides,
  };
}

export function createClientAccountsResponse(accounts?: ClientAccount[]): ClientAccountsResponse {
  return {
    data: accounts || [createClientAccount()],
  };
}

export function createPortfolio(overrides?: Partial<Portfolio>): Portfolio {
  return {
    id: 'portfolio-1',
    name: 'Growth Portfolio',
    description: 'A growth-focused portfolio',
    riskLevel: 'medium',
    userId: '1',
    status: 'draft',
    isPrimary: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

export function createPaginatedPortfoliosResponse(
  portfolios?: Portfolio[],
): PaginatedPortfoliosResponse {
  const data = portfolios || [createPortfolio()];
  return {
    data,
    total: data.length,
    page: 1,
    limit: 20,
    totalPages: 1,
  };
}

export function createQuestion(overrides?: Partial<Question>): Question {
  return {
    id: 'q1',
    name: 'investment_horizon',
    displayName: 'Investment Horizon',
    page: '1',
    sequence: 1,
    questionDetail: 'What is your investment time horizon?',
    answerType: 'SINGLE_CHOICE',
    answerOptions: [
      { label: 'Less than 1 year', value: 'short', score: 1 },
      { label: '1-5 years', value: 'medium', score: 3 },
      { label: 'More than 5 years', value: 'long', score: 5 },
    ],
    ...overrides,
  };
}

export function createSubmissionResponse(
  overrides?: Partial<SubmissionResponse>,
): SubmissionResponse {
  return {
    id: 'submission-1',
    userId: '1',
    questionGoal: 'RISK_PROFILE',
    answerDate: '2024-01-01T00:00:00Z',
    riskProfile: {
      type: 'MODERATE',
      name: 'Moderate',
      score: 50,
      isOverridden: false,
      description: 'Moderate risk tolerance',
    },
    createdAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

export function createFundingRequest(overrides?: Partial<FundingRequest>): FundingRequest {
  return {
    id: 'funding-1',
    accountId: 'account-1',
    requesterId: '1',
    amount: 1000,
    currency: 'SGD',
    status: 'pending_approval',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: '1',
    ...overrides,
  };
}

export function createPaginatedFundingRequestsResponse(
  requests?: FundingRequest[],
): PaginatedFundingRequestsResponse {
  const data = requests || [createFundingRequest()];
  return {
    data,
    total: data.length,
    page: 1,
    limit: 20,
    totalPages: 1,
  };
}

export function createFundingRequestResponse(
  overrides?: Partial<CreateFundingRequestResponse>,
): CreateFundingRequestResponse {
  return {
    id: 'funding-new',
    status: 'pending_approval',
    message: 'Funding request created successfully',
    ...overrides,
  };
}

export function createWithdrawRequest(overrides?: Partial<WithdrawRequest>): WithdrawRequest {
  return {
    id: 'withdraw-1',
    accountId: 'account-1',
    requesterId: '1',
    requestType: 'fund_withdrawal',
    status: 'pending_approval',
    amount: 500,
    currency: 'SGD',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: '1',
    ...overrides,
  };
}

export function createPaginatedWithdrawRequestsResponse(
  requests?: WithdrawRequest[],
): PaginatedWithdrawRequestsResponse {
  const data = requests || [createWithdrawRequest()];
  return {
    data,
    total: data.length,
    page: 1,
    limit: 20,
    totalPages: 1,
  };
}

export function createWithdrawRequestResponse(
  overrides?: Partial<CreateWithdrawRequestResponse>,
): CreateWithdrawRequestResponse {
  return {
    id: 'withdraw-new',
    status: 'draft',
    message: 'Withdraw request created successfully',
    ...overrides,
  };
}

export function createUpdateStrategyResponse(
  overrides?: Partial<UpdateStrategyResponse>,
): UpdateStrategyResponse {
  return {
    ...createPortfolio(),
    ...overrides,
  };
}

export function createHoldingItem(overrides?: Partial<HoldingItem>): HoldingItem {
  return {
    instrumentId: 'inst-1',
    instrumentName: 'Apple Inc.',
    instrumentSymbol: 'AAPL',
    assetClass: 'Equity',
    market: 'US',
    quantity: 150,
    averageCost: 150.0,
    costBasis: 22500.0,
    latestPrice: 175.0,
    marketValue: 26250.0,
    unrealizedPL: 3750.0,
    unrealizedPLPercent: 16.67,
    currency: 'SGD',
    weight: 60,
    ...overrides,
  };
}

export function createAccountHoldingsResponse(
  overrides?: Partial<AccountHoldingsResponse>,
): AccountHoldingsResponse {
  return {
    accountId: 'account-1',
    holdings: [createHoldingItem()],
    totalMarketValue: 26250.0,
    totalCostBasis: 22500.0,
    totalUnrealizedPL: 3750.0,
    totalUnrealizedPLPercent: 16.67,
    currency: 'SGD',
    ...overrides,
  };
}

export function createAccountSummaryResponse(
  overrides?: Partial<AccountSummaryResponse>,
): AccountSummaryResponse {
  return {
    accountId: 'account-1',
    accountName: 'Main Account',
    totalValue: 31250.0,
    cashBalance: 5000.0,
    holdingsValue: 26250.0,
    totalCostBasis: 22500.0,
    totalUnrealizedPL: 3750.0,
    totalUnrealizedPLPercent: 16.67,
    holdingsCount: 1,
    openOrdersCount: 0,
    currency: 'SGD',
    ...overrides,
  };
}

export function createValuationPoint(overrides?: Partial<ValuationPoint>): ValuationPoint {
  return {
    date: '2025-01-31',
    totalValue: 75000,
    ...overrides,
  };
}

export function createValuationHistoryResponse(
  overrides?: Partial<ValuationHistoryResponse>,
): ValuationHistoryResponse {
  return {
    accountId: 'account-1',
    data: [
      createValuationPoint({ date: '2024-12-31', totalValue: 73500 }),
      createValuationPoint({ date: '2025-01-31', totalValue: 75000 }),
    ],
    currency: 'SGD',
    ...overrides,
  };
}
