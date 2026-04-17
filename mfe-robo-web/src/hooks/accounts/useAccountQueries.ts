import { getMyAccounts, updateBankInfo, type UpdateBankInfoRequest } from '@/apis/account';
import { useClientStore } from '@/store/useClientStore';
import { useMutation, useQuery } from '@tanstack/react-query';

/** Returns the effective userId for scoping query keys (null for non-TR). */
function useEffectiveUserId(): string | null {
  return useClientStore((s) => s.selectedClient?.userId ?? null);
}

const accountKeys = {
  all: ['accounts'] as const,
  myAccounts: (userId: string | null) => [...accountKeys.all, 'my-accounts', { userId }] as const,
};

export function useMyAccounts() {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: accountKeys.myAccounts(userId),
    queryFn: () => getMyAccounts(),
  });
}

export function useUpdateBankInfo() {
  return useMutation({
    mutationFn: ({ accountId, data }: { accountId: string; data: UpdateBankInfoRequest }) =>
      updateBankInfo(accountId, data),
  });
}
