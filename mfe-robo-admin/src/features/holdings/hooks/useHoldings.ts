import { useQuery } from '@tanstack/react-query';

import { holdingsApi } from '../apis/holdings';
import type { HoldingsListParams, MovementsListParams } from '../types/holdings.types';

export const holdingsKeys = {
  all: ['holdings'] as const,
  lists: () => [...holdingsKeys.all, 'list'] as const,
  list: (params: unknown) => [...holdingsKeys.lists(), params] as const,
  details: () => [...holdingsKeys.all, 'detail'] as const,
  detail: (accountId: string) => [...holdingsKeys.details(), accountId] as const,
  balance: (accountId: string) => [...holdingsKeys.detail(accountId), 'balance'] as const,
  movements: (accountId: string, params: unknown) =>
    [...holdingsKeys.detail(accountId), 'movements', params] as const,
};

export function useHoldings(params?: HoldingsListParams) {
  return useQuery({
    queryKey: holdingsKeys.list(params),
    queryFn: () => holdingsApi.getAll(params),
  });
}

export function useAccountHoldings(accountId: string) {
  return useQuery({
    queryKey: holdingsKeys.detail(accountId),
    queryFn: () => holdingsApi.getByAccountId(accountId),
    enabled: !!accountId,
  });
}

export function useAccountBalance(accountId: string) {
  return useQuery({
    queryKey: holdingsKeys.balance(accountId),
    queryFn: () => holdingsApi.getAccountBalance(accountId),
    enabled: !!accountId,
  });
}

export function useAccountMovements(accountId: string, params?: MovementsListParams) {
  return useQuery({
    queryKey: holdingsKeys.movements(accountId, params),
    queryFn: () => holdingsApi.getAccountMovements(accountId, params),
    enabled: !!accountId,
  });
}
