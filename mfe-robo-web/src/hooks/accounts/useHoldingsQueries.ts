import { getAccountHoldings, getAccountSummary, getValuationHistory } from '@/apis/holdings';
import { useClientStore } from '@/store/useClientStore';
import { useQuery } from '@tanstack/react-query';

/** Returns the effective userId for scoping query keys (null for non-TR). */
function useEffectiveUserId(): string | null {
  return useClientStore((s) => s.selectedClient?.userId ?? null);
}

const holdingsKeys = {
  all: ['holdings'] as const,
  holdings: (accountId: string, userId: string | null) =>
    [...holdingsKeys.all, 'detail', accountId, { userId }] as const,
  summary: (accountId: string, userId: string | null) =>
    [...holdingsKeys.all, 'summary', accountId, { userId }] as const,
  valuation: (accountId: string, userId: string | null) =>
    [...holdingsKeys.all, 'valuation', accountId, { userId }] as const,
};

export function useAccountHoldings(accountId: string) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: holdingsKeys.holdings(accountId, userId),
    queryFn: () => getAccountHoldings(accountId),
    enabled: !!accountId,
  });
}

export function useAccountSummary(accountId: string) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: holdingsKeys.summary(accountId, userId),
    queryFn: () => getAccountSummary(accountId),
    enabled: !!accountId,
  });
}

export function useValuationHistory(accountId: string) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: holdingsKeys.valuation(accountId, userId),
    queryFn: () => getValuationHistory(accountId),
    enabled: !!accountId,
  });
}
