import { apiManager } from '@/managers/apiManager';

import type {
  AccountHoldingsResponse,
  AccountSummaryResponse,
  ValuationHistoryResponse,
} from '@/types/holdings';

export const getAccountHoldings = async (accountId: string): Promise<AccountHoldingsResponse> => {
  const response = await apiManager.get<AccountHoldingsResponse>(
    `/v1/accounts/${accountId}/holdings`,
  );
  return response;
};

export const getAccountSummary = async (accountId: string): Promise<AccountSummaryResponse> => {
  const response = await apiManager.get<AccountSummaryResponse>(
    `/v1/accounts/${accountId}/summary`,
  );
  return response;
};

export const getValuationHistory = async (
  accountId: string,
  months: number = 12,
): Promise<ValuationHistoryResponse> => {
  const response = await apiManager.get<ValuationHistoryResponse>(
    `/v1/accounts/${accountId}/valuation-history`,
    { params: { months } },
  );
  return response;
};
