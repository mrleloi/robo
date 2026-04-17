import { trApi } from '@/apis/tr';
import { useQuery } from '@tanstack/react-query';

export function useTrAccounts(enabled = true) {
  return useQuery({
    queryKey: ['tr', 'accounts'],
    queryFn: () => trApi.getAccounts(),
    enabled,
  });
}
