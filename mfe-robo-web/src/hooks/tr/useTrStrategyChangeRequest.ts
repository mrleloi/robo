import { trApi, type CreateStrategyChangeRequestPayload } from '@/apis/tr';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { portfolioKeys } from '@/hooks/profiles/usePortfolioQueries';

export function useTrStrategyChangeRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateStrategyChangeRequestPayload) =>
      trApi.createStrategyChangeRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolioRequests'] });
      queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
    },
  });
}
