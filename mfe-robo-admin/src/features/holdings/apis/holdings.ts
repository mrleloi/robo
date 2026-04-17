import { apiManager } from '../../../core/api/apiManager';
import type {
  AccountBalance,
  AccountHolding,
  HoldingsListParams,
  MovementsListParams,
  PaginatedHoldingsResponse,
  PaginatedMovementsResponse,
} from '../types/holdings.types';

const BASE_URL = '/v1/admin/holdings';

export const holdingsApi = {
  getAll: (params?: HoldingsListParams) =>
    apiManager.get<PaginatedHoldingsResponse>(BASE_URL, { params }),

  getByAccountId: (accountId: string) =>
    apiManager.get<{ data: AccountHolding[] }>(`${BASE_URL}/account/${accountId}`),

  getAccountBalance: (accountId: string) =>
    apiManager.get<AccountBalance>(`${BASE_URL}/account/${accountId}/balance`),

  getAccountMovements: (accountId: string, params?: MovementsListParams) =>
    apiManager.get<PaginatedMovementsResponse>(`${BASE_URL}/account/${accountId}/movements`, {
      params,
    }),
};
