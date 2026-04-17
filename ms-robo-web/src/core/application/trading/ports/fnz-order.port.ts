export interface FnzOrderSubmission {
  orderId: string;
  transRefCode: string;
  accountId: string;
  instrumentId: string;
  side: 'BUY' | 'SELL';
  quantity: string;
  price: string;
  currency: string;
}

export interface FnzOrderResponse {
  orderId: string;
  externalRefCode: string;
  status: 'ACCEPTED' | 'REJECTED';
  message?: string;
}

export interface FnzOrderStatusResult {
  externalRefCode: string;
  status: 'PENDING' | 'FILLED' | 'PARTIAL_FILL' | 'CANCELLED' | 'REJECTED';
  filledQuantity?: string;
  filledPrice?: string;
  filledAmount?: string;
  message?: string;
}

export interface FnzHolding {
  instrumentId: string;
  instrumentName: string;
  quantity: string;
  marketValue: { currency: string; amount: string };
  costValue: { currency: string; amount: string };
  portfolioAllocation: number;
}

export interface FnzCashBalance {
  currency: string;
  balance: string;
  availableForWithdrawal: string;
}

export interface FnzOrderPort {
  submitOrders(orders: FnzOrderSubmission[]): Promise<FnzOrderResponse[]>;

  getOrderStatuses(externalRefCodes: string[]): Promise<FnzOrderStatusResult[]>;

  getHoldings(
    accountHierarchyId: string,
    reportingCurrency: string,
  ): Promise<FnzHolding[]>;

  getCashBalances(
    accountHierarchyId: string,
    currency?: string,
  ): Promise<FnzCashBalance[]>;
}
