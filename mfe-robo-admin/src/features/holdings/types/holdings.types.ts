export interface AccountHoldingSummary {
  accountId: string;
  accountName: string;
  clientName: string;
  totalValue: number;
  currency: string;
  holdingsCount: number;
  lastUpdated: string;
}

export interface AccountHolding {
  id: string;
  accountId: string;
  instrumentId: string;
  instrumentName: string;
  ticker: string;
  quantity: number;
  averageCost: number;
  marketPrice: number;
  marketValue: number;
  unrealizedPnL: number;
  currency: string;
}

export interface AccountBalance {
  accountId: string;
  cashBalance: number;
  portfolioValue: number;
  totalValue: number;
  currency: string;
}

export interface AccountMovement {
  id: string;
  accountId: string;
  type: string;
  amount: number;
  currency: string;
  description: string;
  date: string;
}

export interface HoldingsListParams {
  page?: number;
  limit?: number;
  search?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedHoldingsResponse {
  data: AccountHoldingSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MovementsListParams {
  page?: number;
  limit?: number;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedMovementsResponse {
  data: AccountMovement[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
